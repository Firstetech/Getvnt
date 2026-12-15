import { prisma, prismaBatch } from "./db";
import { decryptJson, encryptJson, redactSecrets } from "./crypto";
import { ApiError } from "./http";
import { bool, num, oneOf, optionalStr, stringArray } from "./validation";

/**
 * Platform configuration groups stored in `PlatformConfig` (key/value, JSON).
 * Secrets are encrypted with AES-256-GCM before they touch the database and are
 * never returned to the client.
 */
type FieldKind = "text" | "number" | "boolean" | "secret" | "list" | "select";

export interface ConfigField {
  key: string;
  kind: FieldKind;
  default: unknown;
  options?: string[];
  max?: number;
  min?: number;
}

export const CONFIG_SPECS: Record<string, ConfigField[]> = {
  crm: [
    { key: "defaultTimezone", kind: "text", default: "UTC" },
    { key: "defaultCurrency", kind: "text", default: "USD" },
    {
      key: "leadSources",
      kind: "list",
      default: ["website", "website_chat", "whatsapp", "email", "instagram", "facebook", "api", "webhook", "csv", "manual", "other"],
    },
    { key: "duplicateStrategy", kind: "select", options: ["none", "email", "phone", "both"], default: "email" },
    { key: "autoAssignNewLeads", kind: "boolean", default: false },
    { key: "requireCompanyOnDeal", kind: "boolean", default: false },
    { key: "allowLeadDeletion", kind: "boolean", default: true },
    { key: "consentRequired", kind: "boolean", default: false },
    { key: "defaultPipelineName", kind: "text", default: "Sales Pipeline" },
  ],
  email: [
    { key: "provider", kind: "select", options: ["none", "smtp", "sendgrid", "mailgun", "postmark"], default: "none" },
    { key: "host", kind: "text", default: "" },
    { key: "port", kind: "number", default: 587, min: 1, max: 65535 },
    { key: "secure", kind: "boolean", default: false },
    { key: "user", kind: "text", default: "" },
    { key: "pass", kind: "secret", default: "" },
    { key: "fromEmail", kind: "text", default: "no-reply@getvnt.com" },
    { key: "fromName", kind: "text", default: "GETVNT" },
    { key: "replyTo", kind: "text", default: "" },
  ],
  notifications: [
    { key: "notifyNewTenant", kind: "boolean", default: true },
    { key: "notifyNewTicket", kind: "boolean", default: true },
    { key: "notifyFailedAutomation", kind: "boolean", default: true },
    { key: "notifyInvoicePaid", kind: "boolean", default: true },
    { key: "weeklyDigest", kind: "boolean", default: false },
    { key: "opsEmail", kind: "text", default: "" },
  ],
  security: [
    { key: "minPasswordLength", kind: "number", default: 8, min: 8, max: 128 },
    { key: "requireUppercase", kind: "boolean", default: false },
    { key: "requireNumber", kind: "boolean", default: true },
    { key: "requireSymbol", kind: "boolean", default: false },
    { key: "sessionHours", kind: "number", default: 720, min: 1, max: 2160 },
    { key: "ownerSessionHours", kind: "number", default: 12, min: 1, max: 168 },
    { key: "maxLoginAttempts", kind: "number", default: 10, min: 1, max: 100 },
    { key: "lockoutMinutes", kind: "number", default: 15, min: 1, max: 1440 },
    { key: "ipAllowlist", kind: "list", default: [] },
    { key: "requireMfa", kind: "boolean", default: false },
    { key: "auditRetentionDays", kind: "number", default: 365, min: 30, max: 3650 },
  ],
  billing: [
    { key: "provider", kind: "select", options: ["none", "stripe", "paystack"], default: "none" },
    { key: "publishableKey", kind: "text", default: "" },
    { key: "secretKey", kind: "secret", default: "" },
    { key: "webhookSecret", kind: "secret", default: "" },
    { key: "currency", kind: "text", default: "USD" },
    { key: "trialDays", kind: "number", default: 14, min: 0, max: 365 },
    { key: "invoiceDueDays", kind: "number", default: 7, min: 0, max: 90 },
    { key: "taxRate", kind: "number", default: 0, min: 0, max: 100 },
    { key: "gracePeriodDays", kind: "number", default: 3, min: 0, max: 90 },
  ],
  ai: [
    { key: "defaultProvider", kind: "select", options: ["auto", "openai", "anthropic", "google", "openai_compatible"], default: "auto" },
    { key: "defaultModel", kind: "text", default: "" },
    { key: "allowTenantOverride", kind: "boolean", default: true },
    { key: "monthlyRequestCap", kind: "number", default: 5000, min: 0, max: 1000000 },
    { key: "storePrompts", kind: "boolean", default: false },
  ],
  general: [
    { key: "defaultTimezone", kind: "text", default: "UTC" },
    { key: "defaultCurrency", kind: "text", default: "USD" },
    { key: "trialDays", kind: "number", default: 14, min: 0, max: 365 },
    { key: "supportPhone", kind: "text", default: "" },
    { key: "companyAddress", kind: "text", default: "" },
    { key: "termsUrl", kind: "text", default: "" },
    { key: "privacyUrl", kind: "text", default: "" },
    { key: "maxTenants", kind: "number", default: 0, min: 0, max: 1000000 },
  ],
  support: [
    { key: "supportEmail", kind: "text", default: "support@getvnt.com" },
    { key: "supportPhone", kind: "text", default: "" },
    { key: "slaHours", kind: "number", default: 24, min: 1, max: 720 },
    { key: "autoReply", kind: "boolean", default: true },
  ],
  // ========== NEW CATEGORIES FROM REQUIREMENTS ==========
  identity: [
    { key: "platformName", kind: "text", default: "GETVNT" },
    { key: "logoLightUrl", kind: "text", default: "" },
    { key: "logoDarkUrl", kind: "text", default: "" },
    { key: "faviconUrl", kind: "text", default: "" },
    { key: "primaryColor", kind: "text", default: "#7438ed" },
    { key: "secondaryColor", kind: "text", default: "#12bfa8" },
    { key: "accentColor", kind: "text", default: "#7c3aed" },
    { key: "headingFont", kind: "select", options: ["Poppins", "Inter", "DM Sans", "Manrope", "Montserrat", "Roboto", "Space Grotesk", "Playfair Display"], default: "Poppins" },
    { key: "bodyFont", kind: "select", options: ["Inter", "DM Sans", "Manrope", "Poppins", "Montserrat", "Roboto", "Space Grotesk", "Playfair Display"], default: "Inter" },
    { key: "loginBranding", kind: "text", default: "{}" }, // JSON string for login page branding
    { key: "emailBranding", kind: "text", default: "{}" }, // JSON string for email branding
    { key: "platformDescription", kind: "text", default: "" },
    { key: "supportContactInfo", kind: "text", default: "" },
  ],
  content: [
    { key: "homepageHeroHeadline", kind: "text", default: "AI-Powered CRM & Lead Capture" },
    { key: "homepageDescription", kind: "text", default: "Streamline your sales process with intelligent automation" },
    { key: "heroButtons", kind: "text", default: "[{ \"label\": \"Get Started\", \"href\": \"/auth/register\" }, { \"label\": \"Watch Demo\", \"href\": \"#demo\" }]" },
    { key: "featureDescriptions", kind: "text", default: "{}" },
    { key: "productSections", kind: "text", default: "{}" },
    { key: "pricingPageContent", kind: "text", default: "{}" },
    { key: "faqItems", kind: "text", default: "[]" },
    { key: "testimonials", kind: "text", default: "[]" },
    { key: "footerContent", kind: "text", default: "{}" },
    { key: "navigationItems", kind: "text", default: "[{ \"label\": \"Features\", \"href\": \"#features\" }, { \"label\": \"Pricing\", \"href\": \"#pricing\" }, { \"label\": \"Docs\", \"href\": \"/documentation\" }]" },
    { key: "contactInformation", kind: "text", default: "{}" },
    { key: "legalPageContent", kind: "text", default: "{}" },
  ],
  features: [
    { key: "leadDiscoveryEnabled", kind: "boolean", default: true },
    { key: "leadEnrichmentEnabled", kind: "boolean", default: true },
    { key: "leadQualificationEnabled", kind: "boolean", default: true },
    { key: "aiSalesAssistantEnabled", kind: "boolean", default: true },
    { key: "outreachEnabled", kind: "boolean", default: true },
    { key: "automatedFollowupsEnabled", kind: "boolean", default: true },
    { key: "crmEnabled", kind: "boolean", default: true },
    { key: "salesPipelinesEnabled", kind: "boolean", default: true },
    { key: "analyticsEnabled", kind: "boolean", default: true },
    { key: "integrationsEnabled", kind: "boolean", default: true },
    { key: "importExportEnabled", kind: "boolean", default: true },
    { key: "advancedReportingEnabled", kind: "boolean", default: false },
    { key: "betaFeatures", kind: "list", default: [] },
    { key: "tenantFeatureOverrides", kind: "text", default: "{}" }, // JSON string for tenant-specific feature flags
  ],
  leadDiscovery: [
    { key: "discoverySources", kind: "list", default: ["website", "api", "webhook", "csv"] },
    { key: "enabledExtractionMethods", kind: "list", default: ["dom", "api", "rss"] },
    { key: "crawlingLimits", kind: "text", default: "{\"maxPages\": 100, \"maxDepth\": 3}" },
    { key: "requestIntervals", kind: "number", default: 1000, min: 100, max: 60000 },
    { key: "retryPolicies", kind: "text", default: "{\"maxRetries\": 3, \"backoff\": \"exponential\"}" },
    { key: "maxResultsPerSearch", kind: "number", default: 50, min: 10, max: 500 },
    { key: "enrichmentRules", kind: "text", default: "{}" },
    { key: "duplicateDetectionRules", kind: "text", default: "{}" },
    { key: "dataRetentionSettings", kind: "text", default: "{}" },
    { key: "sourceRestrictions", kind: "text", default: "{}" },
  ],
  workflows: [
    { key: "workflowTemplates", kind: "text", default: "[]" },
    { key: "triggerTypes", kind: "list", default: ["schedule", "event", "webhook", "manual"] },
    { key: "conditionOperators", kind: "list", default: ["equals", "not_equals", "contains", "greater_than", "less_than", "in", "not_in"] },
    { key: "actionTypes", kind: "list", default: ["email", "webhook", "task", "update_field", "create_record", "delay"] },
    { key: "followupSchedules", kind: "text", default: "{}" },
    { key: "retryPolicies", kind: "text", default: "{\"maxRetries\": 3, \"backoff\": \"exponential\"}" },
    { key: "executionLimits", kind: "text", default: "{\"maxConcurrent\": 10, \"maxDurationMinutes\": 60}" },
    { key: "notificationRules", kind: "text", default: "{}" },
    { key: "automationPermissions", kind: "text", default: "{}" },
  ],
  integrations: [
    { key: "smtpHost", kind: "text", default: "" },
    { key: "smtpPort", kind: "number", default: 587, min: 1, max: 65535 },
    { key: "smtpSecure", kind: "boolean", default: false },
    { key: "smtpUser", kind: "text", default: "" },
    { key: "smtpPass", kind: "secret", default: "" },
    { key: "senderName", kind: "text", default: "GETVNT" },
    { key: "senderEmail", kind: "text", default: "no-reply@getvnt.com" },
    { key: "emailTemplates", kind: "text", default: "{}" },
    { key: "whatsappProvider", kind: "select", options: ["none", "twilio", "messagebird", "360dialog"], default: "none" },
    { key: "whatsappConfig", kind: "text", default: "{}" },
    { key: "crmIntegrations", kind: "text", default: "{}" },
    { key: "webhookEndpoints", kind: "text", default: "[]" },
    { key: "notificationProviders", kind: "text", default: "{}" },
    { key: "integrationHealthChecks", kind: "boolean", default: true },
  ],
  registration: [
    { key: "registrationEnabled", kind: "boolean", default: true },
    { key: "emailVerificationRequired", kind: "boolean", default: true },
    { key: "invitationRequired", kind: "boolean", default: false },
    { key: "allowedAccountTypes", kind: "list", default: ["individual", "team"] },
    { key: "workspaceCreationRules", kind: "text", default: "{}" },
    { key: "defaultTenantSettings", kind: "text", default: "{}" },
    { key: "trialActivationPolicy", kind: "select", options: ["automatic", "manual", "approval"], default: "automatic" },
    { key: "accountRestrictions", kind: "text", default: "{}" },
    { key: "verificationPolicies", kind: "text", default: "{}" },
  ],
  operations: [
    { key: "backgroundJobRetryLimits", kind: "number", default: 3, min: 0, max: 10 },
    { key: "queueConcurrency", kind: "number", default: 5, min: 1, max: 100 },
    { key: "notificationDefaults", kind: "text", default: "{}" },
    { key: "maintenanceMode", kind: "boolean", default: false },
    { key: "rateLimits", kind: "text", default: "{\"api\": 1000, \"auth\": 10, \"webhook\": 100}" },
    { key: "uploadSizeLimits", kind: "number", default: 10, min: 1, max: 500 }, // MB
    { key: "jobExecutionLimits", kind: "text", default: "{\"timeoutMinutes\": 30, \"maxRetries\": 3}" },
    { key: "defaultTimezone", kind: "text", default: "UTC" },
    { key: "supportedCurrencies", kind: "list", default: ["USD", "EUR", "GBP", "CAD", "AUD"] },
    { key: "featureRolloutControls", kind: "text", default: "{}" },
  ],
} as const;

export type ConfigCategory = keyof typeof CONFIG_SPECS;

export function isConfigCategory(value: string): value is ConfigCategory {
  return value in CONFIG_SPECS;
}

const SECRET_MASK = "••••••";

export function defaults(category: ConfigCategory): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of CONFIG_SPECS[category]) out[field.key] = field.default;
  return out;
}

export function parseField(field: ConfigField, raw: unknown): unknown {
  switch (field.kind) {
    case "number":
      return num(raw, field.key, { min: field.min, max: field.max });
    case "boolean":
      return bool(raw, Boolean(field.default));
    case "list":
      return stringArray(raw).slice(0, 100);
    case "select":
      return oneOf(raw, field.options ?? [], field.key);
    case "text":
      return optionalStr(raw, 500) ?? "";
    case "secret":
      return optionalStr(raw, 4000) ?? "";
  }
}

/** Fully resolved config including decrypted secrets. Server-side use only. */
export async function getPlatformConfig(category: ConfigCategory): Promise<Record<string, unknown>> {
  const rows = await prisma.platformConfig.findMany({ where: { category } });
  const merged = defaults(category);
  for (const row of rows) {
    const spec = CONFIG_SPECS[category].find((f) => f.key === row.key);
    if (!spec) continue;
    if (row.isSecret) {
      const decoded = decryptJson<{ v?: string }>(typeof row.value === "string" ? row.value : JSON.stringify(row.value));
      merged[row.key] = decoded.v ?? "";
    } else {
      merged[row.key] = row.value;
    }
  }
  return merged;
}

/** Config shape safe to send to the browser: secrets are masked, not omitted. */
export async function getPlatformConfigMasked(category: ConfigCategory) {
  const config = await getPlatformConfig(category);
  const secretsConfigured: string[] = [];
  const safe: Record<string, unknown> = {};
  for (const field of CONFIG_SPECS[category]) {
    const value = config[field.key];
    if (field.kind === "secret") {
      const configured = typeof value === "string" && value.length > 0;
      if (configured) secretsConfigured.push(field.key);
      safe[field.key] = configured ? SECRET_MASK : "";
    } else {
      safe[field.key] = value;
    }
  }
  return { config: safe, secretsConfigured };
}

/** Validates and persists a patch. Returns the masked config. */
export async function updatePlatformConfig(category: ConfigCategory, patch: Record<string, unknown>, ownerId: string) {
  const specs = CONFIG_SPECS[category];
  const ops = [];
  for (const field of specs) {
    if (!(field.key in patch)) continue;
    const raw = patch[field.key];
    const isPlaceholder = raw === SECRET_MASK || raw === "";
    if (field.kind === "secret" && isPlaceholder) continue; // keep existing secret
    const parsed = parseField(field, raw);
    const value = field.kind === "secret" ? encryptJson({ v: parsed }) : parsed;
    ops.push(
      prismaBatch.platformConfig.upsert({
        where: { category_key: { category, key: field.key } },
        create: { category, key: field.key, value: value as never, isSecret: field.kind === "secret", updatedById: ownerId },
        update: { value: value as never, isSecret: field.kind === "secret", updatedById: ownerId },
      }),
    );
  }
  if (ops.length > 0) await prismaBatch.$transaction(ops);
  return getPlatformConfigMasked(category);
}

export interface SecurityPolicy {
  minPasswordLength: number;
  requireUppercase: boolean;
  requireNumber: boolean;
  requireSymbol: boolean;
  sessionHours: number;
  ownerSessionHours: number;
  maxLoginAttempts: number;
  lockoutMinutes: number;
  ipAllowlist: string[];
  requireMfa: boolean;
  auditRetentionDays: number;
}

export async function getSecurityPolicy(): Promise<SecurityPolicy> {
  const c = await getPlatformConfig("security");
  return c as unknown as SecurityPolicy;
}

/** Enforces the configured password policy. Throws 422 with a useful message. */
export function assertPasswordPolicy(password: string, policy: SecurityPolicy): void {
  if (password.length < policy.minPasswordLength) {
    throw new ApiError(`Password must be at least ${policy.minPasswordLength} characters`, 422);
  }
  if (policy.requireUppercase && !/[A-Z]/.test(password)) throw new ApiError("Password must contain an uppercase letter", 422);
  if (policy.requireNumber && !/[0-9]/.test(password)) throw new ApiError("Password must contain a number", 422);
  if (policy.requireSymbol && !/[^A-Za-z0-9]/.test(password)) throw new ApiError("Password must contain a symbol", 422);
}

export async function getEmailConfig() {
  const config = await getPlatformConfig("email");
  return config as Record<string, unknown> & {
    provider: string;
    host: string;
    port: number;
    secure: boolean;
    user: string;
    pass: string;
    fromEmail: string;
    fromName: string;
    replyTo: string;
  };
}

/** Redacted view used in audit metadata. */
export function auditSafe(value: Record<string, unknown>): Record<string, unknown> {
  return redactSecrets(value);
}

/** CIDR-less IP allowlist (exact IPs or comma-free prefixes ending in .*). */
export function ipAllowed(ip: string, allowlist: string[]): boolean {
  if (!allowlist || allowlist.length === 0) return true;
  return allowlist.some((entry) => {
    const rule = entry.trim();
    if (!rule) return false;
    if (rule.endsWith(".*")) return ip.startsWith(rule.slice(0, -1));
    return ip === rule;
  });
}

export function assertIpAllowed(ip: string, allowlist: string[]): void {
  if (!ipAllowed(ip, allowlist)) {
    throw new ApiError("This IP address is not permitted for platform administration", 403);
  }
}
