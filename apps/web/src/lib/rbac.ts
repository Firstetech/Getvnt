import { ApiError } from "./http";

export const RESOURCES = [
  "leads",
  "contacts",
  "companies",
  "deals",
  "pipelines",
  "activities",
  "tasks",
  "automations",
  "conversations",
  "analytics",
  "integrations",
  "team",
  "settings",
  "ai",
  "billing",
] as const;

export type Resource = (typeof RESOURCES)[number];
export type Action = "read" | "write" | "delete" | "manage";

export type PermissionMap = Partial<Record<Resource, Action[]>>;

export type UserRoleKey = "owner" | "admin" | "manager" | "sales_rep" | "support_rep";

export interface Actor {
  id: string;
  role: string;
  customPermissions?: PermissionMap | null;
}

const ALL: Action[] = ["read", "write", "delete", "manage"];

/**
 * Built-in role matrix. `manage` implies read/write/delete on its resource.
 * Tenant administrators never receive SaaS-owner capabilities: SaaS owner
 * access is modelled by the separate Owner identity, not by this matrix.
 */
export const ROLE_PERMISSIONS: Record<UserRoleKey, PermissionMap> = {
  owner: Object.fromEntries(RESOURCES.map((r) => [r, ALL])) as PermissionMap,
  admin: Object.fromEntries(
    RESOURCES.map((r) => [r, r === "billing" ? ["read"] : ALL]),
  ) as PermissionMap,
  manager: {
    leads: ["read", "write", "delete"],
    contacts: ["read", "write", "delete"],
    companies: ["read", "write", "delete"],
    deals: ["read", "write", "delete"],
    pipelines: ["read", "write"],
    activities: ["read", "write", "delete"],
    tasks: ["read", "write", "delete"],
    automations: ["read", "write"],
    conversations: ["read", "write"],
    analytics: ["read"],
    ai: ["read", "write"],
    team: ["read"],
    settings: ["read"],
  },
  sales_rep: {
    leads: ["read", "write"],
    contacts: ["read", "write"],
    companies: ["read", "write"],
    deals: ["read", "write"],
    pipelines: ["read"],
    activities: ["read", "write"],
    tasks: ["read", "write"],
    conversations: ["read", "write"],
    analytics: ["read"],
    ai: ["read"],
    settings: ["read"],
  },
  support_rep: {
    leads: ["read", "write"],
    contacts: ["read", "write"],
    companies: ["read"],
    deals: ["read"],
    pipelines: ["read"],
    activities: ["read", "write"],
    tasks: ["read", "write"],
    conversations: ["read", "write"],
    analytics: ["read"],
    ai: ["read"],
    settings: ["read"],
  },
};

export function permissionsFor(actor: Actor): PermissionMap {
  if (actor.customPermissions) return actor.customPermissions;
  const base = ROLE_PERMISSIONS[(actor.role as UserRoleKey) ?? "sales_rep"] ?? ROLE_PERMISSIONS.sales_rep;
  return base;
}

export function can(actor: Actor, resource: Resource, action: Action): boolean {
  const perms = permissionsFor(actor);
  const actions = perms[resource] ?? [];
  if (actions.includes("manage")) return true;
  if (action === "read") return actions.includes("read") || actions.includes("write");
  return actions.includes(action);
}

export function canAny(actor: Actor, resource: Resource): boolean {
  return can(actor, resource, "read");
}

export function requirePermission(actor: Actor, resource: Resource, action: Action): void {
  if (!can(actor, resource, action)) {
    throw new ApiError(`You do not have permission to ${action} ${resource}`, 403);
  }
}

export function isManagerial(actor: Actor): boolean {
  return actor.role === "owner" || actor.role === "admin" || actor.role === "manager";
}

/** Sales reps may only mutate records they own; managers may mutate any. */
export function assertOwnership(actor: Actor, ownerId: string | null | undefined): void {
  if (isManagerial(actor)) return;
  if (!ownerId || ownerId !== actor.id) {
    throw new ApiError("You can only modify records assigned to you", 403);
  }
}
