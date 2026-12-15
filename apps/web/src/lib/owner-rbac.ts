import { requireOwner, type AuthOwner } from "./auth";
import { ApiError } from "./http";

/**
 * Platform-owner capabilities.
 *
 * These are completely separate from tenant RBAC (`rbac.ts`): a tenant
 * administrator can never gain platform capabilities, and a platform owner is
 * not a tenant user. Every `/api/saas-owner/*` route must go through
 * `requireOwnerCapability()`.
 */
export const OWNER_CAPABILITIES = [
  "overview:read",
  "tenants:read",
  "tenants:write",
  "users:read",
  "users:write",
  "owners:read",
  "owners:write",
  "plans:read",
  "plans:write",
  "billing:read",
  "billing:write",
  "branding:read",
  "branding:write",
  "crm:read",
  "crm:write",
  "ai:read",
  "ai:write",
  "automations:read",
  "automations:write",
  "integrations:read",
  "integrations:write",
  "email:read",
  "email:write",
  "security:read",
  "security:write",
  "api:read",
  "api:write",
  "announcements:read",
  "announcements:write",
  "support:read",
  "support:write",
  "analytics:read",
  "health:read",
  "health:run",
  "backups:read",
  "backups:write",
  "deployments:read",
  "deployments:write",
  "settings:read",
  "settings:write",
  "config:read",
  "config:write",
  "audit:read",
] as const;

export type OwnerCapability = (typeof OWNER_CAPABILITIES)[number];
export type OwnerRoleKey = "super_admin" | "platform_admin" | "support_admin" | "billing_admin" | "readonly";

const READ_ONLY = OWNER_CAPABILITIES.filter((c) => c.endsWith(":read")) as OwnerCapability[];

const PLATFORM_ADMIN: OwnerCapability[] = OWNER_CAPABILITIES.filter(
  (c) => c !== "owners:write" && c !== "security:write" && c !== "config:write",
);

const BILLING_ADMIN: OwnerCapability[] = [
  "overview:read",
  "tenants:read",
  "users:read",
  "plans:read",
  "plans:write",
  "billing:read",
  "billing:write",
  "analytics:read",
  "audit:read",
  "settings:read",
  "config:read",
  "health:read",
  "email:read",
];

const SUPPORT_ADMIN: OwnerCapability[] = [
  "overview:read",
  "tenants:read",
  "users:read",
  "support:read",
  "support:write",
  "announcements:read",
  "integrations:read",
  "automations:read",
  "ai:read",
  "analytics:read",
  "audit:read",
  "health:read",
  "settings:read",
  "config:read",
  "email:read",
  "crm:read",
];

export const OWNER_ROLE_MATRIX: Record<OwnerRoleKey, OwnerCapability[]> = {
  super_admin: [...OWNER_CAPABILITIES],
  platform_admin: PLATFORM_ADMIN,
  billing_admin: BILLING_ADMIN,
  support_admin: SUPPORT_ADMIN,
  readonly: READ_ONLY,
};

export function isOwnerRole(value: string): value is OwnerRoleKey {
  return value in OWNER_ROLE_MATRIX;
}

export function capabilitiesFor(role: string): OwnerCapability[] {
  return OWNER_ROLE_MATRIX[(role as OwnerRoleKey) ?? "readonly"] ?? READ_ONLY;
}

export function ownerCan(role: string, capability: OwnerCapability): boolean {
  return capabilitiesFor(role).includes(capability);
}

/** Throws 401 when unauthenticated and 403 when the role lacks the capability. */
export async function requireOwnerCapability(capability: OwnerCapability): Promise<AuthOwner> {
  const owner = await requireOwner();
  if (!isOwnerRole(owner.role) || !ownerCan(owner.role, capability)) {
    throw new ApiError(`Your platform role (${owner.role}) cannot ${describe(capability)}`, 403);
  }
  return owner;
}

/** Convenience for pages/APIs that need any of several capabilities. */
export function ownerCanAny(role: string, capabilities: OwnerCapability[]): boolean {
  return capabilities.some((c) => ownerCan(role, c));
}

export function describe(capability: OwnerCapability): string {
  const [resource, action] = capability.split(":");
  return `${action} ${resource}`;
}
