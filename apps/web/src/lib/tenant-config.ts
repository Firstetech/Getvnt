import { prisma } from "./db";
import { decryptJson, encryptJson } from "./crypto";
import { ApiError } from "./http";
import {
  CONFIG_SPECS,
  ConfigCategory,
  isConfigCategory,
  getPlatformConfig as getPlatformConfigFromOwnerConfig,
  getPlatformConfigMasked as getPlatformConfigMaskedFromOwnerConfig,
  updatePlatformConfig as updatePlatformConfigFromOwnerConfig,
} from "./owner-config";

export interface TenantConfigField {
  key: string;
  category: string;
  value: unknown;
  isOverridden: boolean;
  defaultValue: unknown;
  description: string;
  editable: boolean;
  validationSchema?: Record<string, unknown>;
}

export interface ResolvedTenantConfig {
  [category: string]: {
    [key: string]: TenantConfigField;
  };
}

/**
 * Configuration inheritance hierarchy (highest to lowest priority):
 * 1. Immutable application security rules (hardcoded)
 * 2. Super Owner platform policies (PlatformConfig)
 * 3. Subscription plan entitlements (Plan)
 * 4. Tenant-specific settings (Tenant.settings)
 * 5. Individual user preferences (User settings)
 * 6. Application defaults (CONFIG_SPECS defaults)
 */

/**
 * Get tenant-specific configuration overrides
 * Returns settings stored with "category.key" format
 */
export async function getTenantConfigOverrides(tenantId: string): Promise<Record<string, unknown>> {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { settings: true, planId: true },
  });
  
  return (tenant?.settings as Record<string, unknown>) ?? {};
}

/**
 * Get the subscription plan entitlements for a tenant
 */
export async function getPlanEntitlements(tenantId: string): Promise<{ entitlements: Record<string, boolean>; features: string[] }> {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { plan: { select: { entitlements: true, features: true } } },
  });
  
  return {
    entitlements: (tenant?.plan?.entitlements as Record<string, boolean>) ?? {},
    features: (tenant?.plan?.features as string[]) ?? [],
  };
}

/**
 * Resolve configuration for a specific tenant with full inheritance hierarchy
 */
export async function resolveTenantConfig(tenantId: string): Promise<ResolvedTenantConfig> {
  const [tenantOverrides, planEntitlements, platformConfig] = await Promise.all([
    getTenantConfigOverrides(tenantId),
    getPlanEntitlements(tenantId),
    getAllPlatformConfig(),
  ]);

  const resolved: ResolvedTenantConfig = {};

  for (const [category, specs] of Object.entries(CONFIG_SPECS)) {
    resolved[category] = {};
    
    for (const spec of specs) {
      // Use prefixed key for tenant override lookup to prevent collisions
      const tenantKey = `${category}.${spec.key}`;
      const platformValue = platformConfig[category]?.[spec.key] ?? spec.default;
      const tenantValue = tenantOverrides[tenantKey];
      const isOverridden = tenantKey in tenantOverrides;
      
      // Check if this setting is restricted by plan entitlements
      const isFeatureRestricted = isFeatureRestrictedByPlan(spec.key, category, planEntitlements);
      
      resolved[category][spec.key] = {
        key: spec.key,
        category,
        value: isOverridden ? tenantValue : platformValue,
        isOverridden,
        defaultValue: spec.default,
        description: getSettingDescription(category, spec.key),
        editable: !isFeatureRestricted && isTenantEditableSetting(category, spec.key),
        validationSchema: getValidationSchema(spec),
      };
    }
  }

  return resolved;
}

/**
 * Get all platform configuration categories
 */
async function getAllPlatformConfig(): Promise<Record<string, Record<string, unknown>>> {
  const categories = Object.keys(CONFIG_SPECS) as ConfigCategory[];
  const result: Record<string, Record<string, unknown>> = {};
  
  for (const category of categories) {
    result[category] = await getPlatformConfigFromOwnerConfig(category);
  }
  
  return result;
}

/**
 * Check if a setting is restricted by the tenant's plan
 */
function isFeatureRestrictedByPlan(
  settingKey: string,
  category: string,
  planEntitlements: { entitlements: Record<string, boolean>; features: string[] }
): boolean {
  // Map settings to feature entitlements
  const featureMapping: Record<string, string> = {
    // AI features
    "defaultProvider": "ai",
    "defaultModel": "ai",
    "monthlyRequestCap": "ai",
    "allowTenantOverride": "ai",
    
    // CRM features
    "leadSources": "crm",
    "duplicateStrategy": "crm",
    "autoAssignNewLeads": "crm",
    "requireCompanyOnDeal": "crm",
    
    // Automation features
    "maxConcurrentWorkflows": "automation",
    "maxWorkflowSteps": "automation",
    
    // Integration features
    "webhookEnabled": "integrations",
    "smtpEnabled": "integrations",
  };

  const feature = featureMapping[settingKey];
  if (!feature) return false;

  // Check if feature is in plan entitlements
  if (planEntitlements.entitlements[feature] === false) return true;
  if (planEntitlements.features.includes(feature) === false && planEntitlements.features.length > 0) return true;

  return false;
}

/**
 * Check if a tenant can edit a specific setting
 */
function isTenantEditableSetting(category: string, key: string): boolean {
  // Settings that tenants CANNOT override (platform-level only)
  const platformOnlySettings = new Set([
    // Security
    "minPasswordLength",
    "requireUppercase",
    "requireNumber",
    "requireSymbol",
    "sessionHours",
    "ownerSessionHours",
    "maxLoginAttempts",
    "lockoutMinutes",
    "ipAllowlist",
    "requireMfa",
    "auditRetentionDays",
    // Billing
    "provider",
    "secretKey",
    "webhookSecret",
    "currency",
    "invoiceDueDays",
    "taxRate",
    "gracePeriodDays",
    // Platform operations
    "backgroundJobRetryLimit",
    "queueConcurrency",
    "maintenanceMode",
    "globalRateLimit",
    "uploadSizeLimit",
    "jobExecutionTimeout",
    "defaultTimezone",
    "supportedCurrencies",
    "featureRolloutControls",
    // Registration
    "registrationEnabled",
    "emailVerificationRequired",
    "invitationRequired",
    "allowedAccountTypes",
    "defaultTenantPlan",
    "trialActivationPolicy",
    "accountRestrictions",
    // AI
    "defaultProvider",
    "allowTenantOverride",
  ]);

  return !platformOnlySettings.has(key);
}

/**
 * Get human-readable description for a setting
 */
function getSettingDescription(category: string, key: string): string {
  const descriptions: Record<string, Record<string, string>> = {
    crm: {
      defaultTimezone: "Default timezone for new tenants and CRM activities",
      defaultCurrency: "Default currency for deals and reporting",
      leadSources: "Available lead source options",
      duplicateStrategy: "How to detect duplicate leads",
      autoAssignNewLeads: "Automatically assign new leads to team members",
      requireCompanyOnDeal: "Require company association when creating deals",
      allowLeadDeletion: "Allow users to delete leads",
      consentRequired: "Require consent before adding contacts",
      defaultPipelineName: "Default pipeline name for new tenants",
    },
    email: {
      provider: "Email provider (SMTP or none)",
      host: "SMTP server hostname",
      port: "SMTP server port",
      secure: "Use TLS/SSL for SMTP connection",
      user: "SMTP username",
      pass: "SMTP password (encrypted)",
      fromEmail: "Default sender email address",
      fromName: "Default sender name",
      replyTo: "Reply-to email address",
    },
    notifications: {
      notifyNewTenant: "Notify platform admins when new tenant signs up",
      notifyNewTicket: "Notify admins of new support tickets",
      notifyFailedAutomation: "Notify on automation failures",
      notifyInvoicePaid: "Notify on invoice payments",
      weeklyDigest: "Send weekly digest emails",
      opsEmail: "Operations team email for alerts",
    },
    security: {
      minPasswordLength: "Minimum password length",
      requireUppercase: "Require uppercase letter in password",
      requireNumber: "Require number in password",
      requireSymbol: "Require symbol in password",
      sessionHours: "User session duration in hours",
      ownerSessionHours: "Owner session duration in hours",
      maxLoginAttempts: "Max failed login attempts before lockout",
      lockoutMinutes: "Lockout duration in minutes",
      ipAllowlist: "Allowed IP addresses for platform admin access",
      requireMfa: "Require multi-factor authentication",
      auditRetentionDays: "Audit log retention period in days",
    },
    billing: {
      provider: "Payment provider",
      publishableKey: "Stripe/Paystack publishable key",
      secretKey: "Payment provider secret key (encrypted)",
      webhookSecret: "Webhook secret for payment events (encrypted)",
      currency: "Default billing currency",
      trialDays: "Trial period in days",
      invoiceDueDays: "Days until invoice is due",
      taxRate: "Default tax rate percentage",
      gracePeriodDays: "Grace period for failed payments",
    },
    ai: {
      defaultProvider: "Default AI provider",
      defaultModel: "Default AI model",
      allowTenantOverride: "Allow tenants to configure their own AI",
      monthlyRequestCap: "Monthly AI request limit per tenant",
      storePrompts: "Store AI prompts in database for versioning",
      systemPrompt: "System prompt for AI interactions",
      qualificationPrompt: "Prompt for lead qualification",
      leadScoringPrompt: "Prompt for lead scoring",
      outreachPrompt: "Prompt for outreach generation",
      followUpPrompt: "Prompt for follow-up messages",
      aiResponseStyle: "Default AI response style",
      maxTokens: "Maximum tokens per AI response",
      temperature: "AI response temperature",
      aiUsageQuota: "Platform-wide AI usage quota",
    },
    general: {
      defaultTimezone: "Platform default timezone",
      defaultCurrency: "Platform default currency",
      trialDays: "Default trial period in days",
      supportPhone: "Platform support phone number",
      companyAddress: "Company legal address",
      termsUrl: "Terms of service URL",
      privacyUrl: "Privacy policy URL",
      maxTenants: "Maximum number of tenants (0 = unlimited)",
    },
    support: {
      supportEmail: "Support email address",
      supportPhone: "Support phone number",
      slaHours: "Support SLA response time in hours",
      autoReply: "Send automatic reply to support requests",
    },
    identity: {
      platformName: "Platform display name",
      platformDescription: "Platform description",
      logoLightUrl: "Light theme logo URL",
      logoDarkUrl: "Dark theme logo URL",
      faviconUrl: "Favicon URL",
      primaryColor: "Primary brand color",
      secondaryColor: "Secondary brand color",
      accentColor: "Accent brand color",
      headingFont: "Heading font family",
      bodyFont: "Body font family",
      loginBranding: "Login page branding settings",
      emailBranding: "Email template branding",
      supportContactInfo: "Default support contact information",
    },
    content: {
      heroHeadline: "Homepage hero headline",
      heroDescription: "Homepage hero description",
      heroButtons: "Hero button configuration",
      featureDescriptions: "Feature section descriptions",
      productSections: "Product page sections",
      pricingContent: "Pricing page content",
      faqItems: "FAQ items",
      testimonials: "Customer testimonials",
      footerContent: "Footer content",
      navigationItems: "Navigation menu items",
      contactInfo: "Contact information",
      legalContent: "Legal page content",
    },
    features: {
      featureLeadDiscovery: "Enable lead discovery feature",
      featureLeadEnrichment: "Enable lead enrichment feature",
      featureLeadQualification: "Enable lead qualification feature",
      featureAiSalesAssistant: "Enable AI sales assistant",
      featureOutreach: "Enable outreach feature",
      featureAutomatedFollowups: "Enable automated follow-ups",
      featureCrm: "Enable CRM feature",
      featureSalesPipelines: "Enable sales pipelines",
      featureAnalytics: "Enable analytics feature",
      featureIntegrations: "Enable integrations",
      featureImportExport: "Enable import/export",
      featureAdvancedReporting: "Enable advanced reporting",
      betaFeatureAccess: "Beta features available to selected tenants",
    },
    discovery: {
      discoverySources: "Enabled discovery sources",
      extractionMethods: "Enabled extraction methods",
      crawlingLimit: "Maximum pages to crawl per search",
      requestIntervalMs: "Interval between requests in milliseconds",
      retryPolicy: "Retry policy for failed requests",
      maxResultsPerSearch: "Maximum results per search",
      enrichmentRules: "Data enrichment rules",
      duplicateDetectionRules: "Duplicate detection configuration",
      dataRetentionDays: "Data retention period in days",
      sourceRestrictions: "Source-specific restrictions",
    },
    workflows: {
      workflowTemplates: "Available workflow templates",
      triggers: "Available automation triggers",
      conditions: "Available automation conditions",
      actions: "Available automation actions",
      followUpSchedules: "Default follow-up schedules",
      retryPolicies: "Automation retry policies",
      executionLimits: "Execution limits and timeouts",
      notificationRules: "Automation notification rules",
      automationPermissions: "Automation permissions by role",
    },
    integrations: {
      smtpHost: "SMTP server host",
      smtpPort: "SMTP server port",
      smtpUser: "SMTP username",
      smtpPass: "SMTP password (encrypted)",
      smtpSecure: "Use secure SMTP connection",
      emailSenderName: "Default email sender name",
      emailSenderEmail: "Default email sender address",
      whatsappProvider: "WhatsApp provider configuration",
      crmIntegrations: "CRM integration settings",
      webhookEndpoints: "Webhook endpoint configurations",
      notificationProviders: "Notification provider settings",
      integrationHealthChecks: "Enable integration health checks",
    },
    registration: {
      registrationEnabled: "Allow new tenant registration",
      emailVerificationRequired: "Require email verification",
      invitationRequired: "Require invitation to register",
      allowedAccountTypes: "Allowed account types",
      workspaceCreationRules: "Workspace creation rules",
      defaultTenantSettings: "Default settings for new tenants",
      trialActivationPolicy: "Trial activation policy",
      accountRestrictions: "Account-level restrictions",
    },
    operations: {
      backgroundJobRetryLimit: "Background job retry limit",
      queueConcurrency: "Queue worker concurrency",
      notificationDefaults: "Default notification settings",
      maintenanceMode: "Platform maintenance mode",
      globalRateLimit: "Global API rate limit",
      uploadSizeLimit: "Maximum upload size in MB",
      jobExecutionTimeout: "Job execution timeout in seconds",
      defaultTimezone: "Platform default timezone",
      supportedCurrencies: "Supported currencies",
      featureRolloutControls: "Feature rollout controls",
    },
  };

  return descriptions[category]?.[key] ?? `${category}.${key} setting`;
}

/**
 * Get validation schema for a setting
 */
function getValidationSchema(spec: { kind: string; options?: string[]; min?: number; max?: number }): Record<string, unknown> {
  const schema: Record<string, unknown> = { type: spec.kind };
  
  if (spec.options) schema.enum = spec.options;
  if (spec.min !== undefined) schema.minimum = spec.min;
  if (spec.max !== undefined) schema.maximum = spec.max;
  
  return schema;
}

/**
 * Update tenant-specific configuration overrides
 * Uses category-prefixed keys to prevent key collisions between categories
 */
export async function updateTenantConfig(
  tenantId: string,
  updates: Record<string, unknown>,
  actorId: string
): Promise<void> {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { settings: true },
  });

  const currentSettings = (tenant?.settings as Record<string, unknown>) ?? {};
  
  // Flatten nested category structure with category prefix to prevent collisions
  // { category: { key: value } } -> { "category.key": value }
  const flatUpdates: Record<string, unknown> = {};
  for (const [category, settings] of Object.entries(updates)) {
    if (typeof settings === "object" && settings !== null) {
      for (const [key, value] of Object.entries(settings as Record<string, unknown>)) {
        flatUpdates[`${category}.${key}`] = value;
      }
    }
  }
  
  const newSettings = { ...currentSettings, ...flatUpdates };

  await prisma.tenant.update({
    where: { id: tenantId },
    data: { settings: newSettings as any },
  });

  // Audit log
  await prisma.auditLog.create({
    data: {
      tenantId,
      actorType: "user",
      actorId,
      action: "tenant.config_updated",
      entityType: "tenant_config",
      entityId: tenantId,
      metadata: { keys: Object.keys(flatUpdates) },
    },
  });
}

/**
 * Get masked tenant config (for API responses)
 */
export async function getTenantConfigMasked(tenantId: string): Promise<{
  config: ResolvedTenantConfig;
  secretsConfigured: Record<string, string[]>;
}> {
  const resolved = await resolveTenantConfig(tenantId);
  const secretsConfigured: Record<string, string[]> = {};

  for (const [category, settings] of Object.entries(resolved)) {
    for (const [key, setting] of Object.entries(settings)) {
      const spec = CONFIG_SPECS[category as ConfigCategory]?.find(s => s.key === key);
      if (spec?.kind === "secret") {
        const hasValue = typeof setting.value === "string" && setting.value.length > 0;
        if (hasValue) {
          secretsConfigured[category] = secretsConfigured[category] ?? [];
          secretsConfigured[category].push(key);
        }
      }
    }
  }

  return { config: resolved, secretsConfigured };
}