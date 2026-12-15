# GETVNT Configuration Audit Report - Phase 1

## Executive Summary

The GETVNT platform already has significant configuration infrastructure in place (`PlatformConfig` model, `CONFIG_SPECS`, category-based APIs), but many critical business values remain hardcoded in source code. This audit identifies what should be moved to database-driven configuration versus what must remain in code.

---

## Category 1: Application Logic That Must Remain IN Code

| Value | Location | Reason |
|---|---|---|
| Authentication flow (sign in/out, session management) | `lib/auth.ts`, middleware | Security-critical; cannot be user-configurable |
| RBAC enforcement logic | `lib/rbac.ts`, `lib/owner-rbac.ts` | Permission system must be consistent |
| Prisma schema relations & database structure | `prisma/schema.prisma` | Defines data model, not runtime config |
| API route authentication guards | All `api/*/route.ts` files | Must enforce security uniformly |
| Audit logging framework | `lib/audit.ts` | Must capture all changes immutably |
| Core business rules that affect security | Various validation layers | Cannot be arbitrarily changed via dashboard |
| Email sending infrastructure (SMTP connection logic) | `lib/platform-email.ts` | Delivery system, not policy |
| Automation engine trigger logic | `lib/automation/engine.ts` | Workflow execution must be deterministic |

---

## Category 2: Platform-Wide Configuration (Should Be DB-Driven)

| Value | Current State | Proposed DB Path |
|---|---|---|
| **Platform display name** | Hardcoded "GETVNT" in metadata, landing pages | `PlatformConfig` category: `identity` |
| **Logo URL** | `BrandSettings` component with local storage | `PlatformConfig` key: `logoLightUrl` / `logoDarkUrl` |
| **Favicon URL** | Hardcoded in `BrandSettings.defaultBrandSettings` | `PlatformConfig` key: `faviconUrl` |
| **Primary colour** | `#7438ed` default in Tenant + Brand brand | `PlatformConfig` key: `primaryColor` |
| **Secondary colour** | `#12bfa8` default in Tenant + Brand brand | `PlatformConfig` key: `secondaryColor` |
| **Accent colour** | `#7c3aed` default in Tenant + Brand brand | `PlatformConfig` key: `accentColor` |
| **Heading font** | `Poppins` default in Tenant brand settings | `PlatformConfig` key: `headingFont` |
| **Body font** | `Inter` default in Tenant brand settings | `PlatformConfig` key: `bodyFont` |
| **Default timezone** | `"UTC"` in `CONFIG_SPECS.crm` + Tenant model | `PlatformConfig` key: `defaultTimezone` (already partially configured) |
| **Default currency** | `"USD"` everywhere | `PlatformConfig` key: `defaultCurrency` (already partially configured) |
| **Homepage hero headline** | Hardcoded in landing page metadata | `PlatformConfig` key: `homepageHeroHeadline` |
| **Homepage description** | Hardcoded in landing page metadata | `PlatformConfig` key: `homepageHeroDescription` |
| **Hero button text/destinations** | Hardcoded in landing page components | `PlatformConfig` key: `homepageHeroButtons` |
| **Feature descriptions** | Likely hardcoded in various pages | `PlatformConfig` category: `content` |
| **FAQ items** | Likely hardcoded or in CMS | `PlatformConfig` category: `content` |
| **Testimonials** | Likely hardcoded | `PlatformConfig` category: `content` |
| **Footer content** | Hardcoded in layout components | `PlatformConfig` key: `footerContent` |
| **Navigation labels/links** | Hardcoded in navigation components | `PlatformConfig` category: `navigation` |
| **Contact information** | Hardcoded in contact pages | `PlatformConfig` key: `supportContact` |
| **Legal page content** | Hardcoded in documentation/about pages | `PlatformConfig` category: `legal` |
| **Pricing page content** | Partially in Plan model, partially hardcoded | `PlatformConfig` category: `pricing-content` |
| **Trial duration** | Implicit in plan logic, not explicitly configured | `PlatformConfig` key: `defaultTrialDuration` |
| **Trial activation rules** | Part of onboarding flow | `PlatformConfig` key: `trialActivationPolicy` |
| **Registration availability** | `requirePlatformAuth` gates access | `PlatformConfig` key: `registrationEnabled` |
| **Email verification requirement** | Built into auth flow | `PlatformConfig` key: `emailVerificationRequired` |
| **Invitation requirements** | Invite flow in auth | `PlatformConfig` key: `invitationsRequired` |
| **Minimum password length** | `CONFIG_SPECS.security` | Already configured ✓ |
| **Require uppercase in password** | `CONFIG_SPECS.security` | Already configured ✓ |
| **Require symbols in password** | `CONFIG_SPECS.security` | Already configured ✓ |
| **Sensitive IP allowlist** | `CONFIG_SPECS.security.ipAllowed` | Already configured ✓ |
| **SMTP provider** | `CONFIG_SPECS.email.provider` | Already configured ✓ |
| **SMTP host/port/secure** | `CONFIG_SPECS.email` | Already configured ✓ |
| **SMTP fromEmail/fromName** | `CONFIG_SPECS.email` | Already configured ✓ |
| **Weekly digest enabled** | `CONFIG_SPECS.notifications` | Already configured ✓ |
| **Ops email** | `CONFIG_SPECS.notifications.opsEmail` | Already configured ✓ |
| **AI provider configuration** | `AiProvider` model + API routes | Already configured ✓ |
| **AI model names** | `AiProvider.model` | Already configured ✓ |
| **AI temperature** | `AiProvider.temperature` | Already configured ✓ |
| **AI max tokens** | `AiProvider.maxTokens` | Already configured ✓ |
| **Lead discovery sources** | `CONFIG_SPECS.crm.leadSources` | Already configured ✓ |
| **Duplicate strategy** | `CONFIG_SPECS.crm.duplicateStrategy` | Already configured ✓ |
| **Auto-assign new leads** | `CONFIG_SPECS.crm.autoAssignNewLeads` | Already configured ✓ |
| **Default pipeline name** | `CONFIG_SPECS.crm.defaultPipelineName` | Already configured ✓ |
| **Consent required** | `CONFIG_SPECS.crm.consentRequired` | Already configured ✓ |
| **Notification preferences** | `CONFIG_SPECS.notifications` | Already configured ✓ |
| **Email template defaults** | May be hardcoded in automation | Should be `PlatformConfig` category: `email-templates` |
| **Rate limits** | May be hardcoded in `lib/rate-limit.ts` | Should be `PlatformConfig` |
| **Background job retry limits** | May be hardcoded | Should be `PlatformConfig` category: `operations` |
| **Queue concurrency** | May be hardcoded | Should be `PlatformConfig` category: `operations` |
| **Upload size limits** | May be hardcoded in API routes | Should be `PlatformConfig` key: `maxUploadSize` |
| **Maintenance mode flag** | Likely hardcoded or non-existent | `PlatformConfig` key: `maintenanceMode` |
| **Supported currencies list** | Hardcoded as "USD" everywhere | `PlatformConfig` key: `supportedCurrencies` |
| **Feature flags (global)** | May exist in code | Should be `PlatformConfig` category: `features` |

---

## Category 3: Tenant-Specific Configuration

| Value | Current State | Proposed DB Path |
|---|---|---|
| **Tenant primary colour** | Overrides platform default in Tenant model | Already in Tenant schema ✓ |
| **Tenant secondary colour** | Overrides platform default in Tenant model | Already in Tenant schema ✓ |
| **Tenant accent colour** | Overrides platform default in Tenant model | Already in Tenant schema ✓ |
| **Tenant logo light** | Overrides platform default in Tenant model | Already in Tenant schema ✓ |
| **Tenant logo dark** | Overrides platform default in Tenant model | Already in Tenant schema ✓ |
| **Tenant favicon** | Overrides platform default in Tenant model | Already in Tenant schema ✓ |
| **Tenant timezone** | `"UTC"` default in Tenant model | Already in Tenant schema ✓ |
| **Tenant currency** | `"USD"` default in Tenant model | Already in Tenant schema ✓ |
| **Trial duration per plan** | Defined in Plan model | Already in Plan schema ✓ |
| **Tenant feature restrictions** | Per-plan entitlements | Already in Plan.features ✓ |
| **Tenant AI provider** | Can be set per-tenant | `Tenant.aiConfig` relation ✓ |
| **Tenant SMTP settings** | Encrypted in PlatformConfig or tenant-specific | Needs careful scope design |
| **Tenant registration settings** | May override platform | Should have tenant-specific PlatformConfig entries |

---

## Category 4: User-Specific Preferences

| Value | Location | Notes |
|---|---|---|
| **User theme preference** (light/dark) | Likely in session or cookie | Not currently configured in DB |
| **User timezone override** | Per-user setting possible | Could use PlatformConfig |
| **User notification preferences** | Partial in system | Could expand PlatformConfig scope |

---

## Category 5: Infrastructure Secrets

| Value | Current Storage | Notes |
|---|---|---|
| **SMTP password** | Encrypted via `encryptJson`/`decryptJson` in `lib/crypto.ts` | Already handled ✓ |
| **AI provider API keys** | `AiProvider.apiKeyEnc` encrypted | Already handled ✓ |
| **IP allowlist entries** | `CONFIG_SPECS.security` - not stored in DB permanently | Design note |
| **Session secrets** | Next.js config/env | Not in database |

---

## Category 6: Default Values That Should Be in Database

| Value | Current Default | Recommendation |
|---|---|---|
| All platform-wide strings listed in Category 2 | Hardcoded in source | Move to `PlatformConfig` table with defaults |
| All numeric limits listed in Category 2 | Scattered in code | Consolidate in `PlatformConfig` |
| All boolean flags listed in Category 2 | Scattered in code | Consolidate in `PlatformConfig` |
| Feature availability defaults | Likely in code | Move to `PlatformConfig` category: `features` |
| AI provider fallback order | May be hardcoded | Move to `PlatformConfig` category: `ai` |
| Lead scoring weights | May be hardcoded | Move to `PlatformConfig` category: `crm` |
| Qualification criteria | May be hardcoded | Move to `PlatformConfig` category: `crm` |
| CRM pipeline stage colours | Partially in API routes | Move to `PlatformConfig` category: `crm` |
| Automation template defaults | In `lib/automation/templates.ts` | Move to `PlatformConfig` category: `workflow` |
| Follow-up email templates | In `lib/automation/templates.ts` | Move to `PlatformConfig` category: `email-templates` |
| Registration page text | Hardcoded in components | Move to `PlatformConfig` category: `identity` |
| Onboarding/welcome email content | May be hardcoded | Move to `PlatformConfig` category: `email-templates` |
| Default deal values | In API route handlers | Move to `PlatformConfig` |
| Default task templates | In automation engine | Move to `PlatformConfig` |
| Default goal configuration | In goals API | Move to `PlatformConfig` |

---

## Key Findings

1. **Good news**: The platform already has a `PlatformConfig` model (`prisma/schema.prisma:1250`) with category/key/value structure and `CONFIG_SPECS` in `owner-config.ts` with specs for crm, email, notifications, security categories.

2. **Good news**: Email configuration is already partially configured via `CONFIG_SPECS.email` with provider, host, port, secure, user, pass, fromEmail, fromName, replyTo.

3. **Good news**: Security defaults (minPasswordLength, requireUppercase, requireSymbols) are already in `CONFIG_SPECS.security`.

4. **Good news**: Notification preferences are already in `CONFIG_SPECS.notifications`.

5. **Good news**: Lead discovery sources, duplicate strategy, auto-assign, and default pipeline are already in `CONFIG_SPECS.crm`.

6. **Concern**: Many platform-wide strings and values are still hardcoded in source code (landing pages, branding defaults, feature descriptions, FAQ, testimonials, footer, legal content, etc.).

7. **Concern**: The `BrandSettings` component defaults are hardcoded (`defaultBrandSettings` at `lib/brand/types.ts:25-36`).

8. **Concern**: Plan limits (maxUsers, maxContacts, maxLeads, etc.) are defined in the Plan model but could benefit from being more dynamically configurable via PlatformConfig.

9. **Concern**: Trial duration is not explicitly configured; it's implied in plan logic.

10. **Concern**: Many content pages (legal, FAQ, testimonials) likely have hardcoded content.

---

## Recommendations

1. **Leverage existing infrastructure**: The `PlatformConfig` model and `CONFIG_SPECS` are already built. Extend these rather than creating new models.

2. **Organize by category**: Use the existing category system (crm, email, notifications, security) and add new categories: identity, content, features, ai, operations, etc.

3. **Maintain backward compatibility**: Existing CONFIG_SPECS should continue to work; new entries should be additive.

4. **Secure secrets properly**: Continue using encryption for SMTP passwords and API keys.

5. **Implement rollback**: The PlatformConfig model needs version tracking or audit trail for safe rollback.

6. **Frontend integration**: The `getPlatformConfigMasked` and `updatePlatformConfig` APIs already exist; use these for the Configuration Centre.

7. **Tenant isolation**: Ensure tenant-specific settings don't override platform-wide security policies.

8. **Priority hierarchy**: Establish clear precedence: Security policies > Super Owner policies > Plan entitlements > Tenant settings > User preferences > Defaults.

---