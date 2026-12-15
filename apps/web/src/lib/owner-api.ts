import { errorResponse } from "./http";
import { requireOwnerCapability, type OwnerCapability } from "./owner-rbac";
import type { AuthOwner } from "./auth";

/**
 * Wraps a SaaS-owner route handler with authentication, capability enforcement
 * and consistent error mapping. Every platform route must use this.
 */
export function withOwner<Ctx = unknown>(
  capability: OwnerCapability,
  handler: (args: { owner: AuthOwner; request: Request; ctx: Ctx }) => Promise<Response>,
) {
  return async (request: Request, ctx: Ctx): Promise<Response> => {
    try {
      const owner = await requireOwnerCapability(capability);
      return await handler({ owner, request, ctx });
    } catch (err) {
      return errorResponse(err);
    }
  };
}

/** Capability required to read/write a configuration category. */
export function capabilityForCategory(category: string, action: "read" | "write"): OwnerCapability {
  const map: Record<string, [OwnerCapability, OwnerCapability]> = {
    crm: ["crm:read", "crm:write"],
    email: ["email:read", "email:write"],
    notifications: ["email:read", "email:write"],
    security: ["security:read", "security:write"],
    billing: ["billing:read", "billing:write"],
    ai: ["ai:read", "ai:write"],
    support: ["support:read", "support:write"],
    general: ["settings:read", "settings:write"],
  };
  const pair = map[category];
  if (!pair) throw new Error(`Unknown configuration category: ${category}`);
  return action === "read" ? pair[0] : pair[1];
}

/** Scopes available for platform API keys. */
export const PLATFORM_API_SCOPES = [
  "tenants.read",
  "tenants.write",
  "users.read",
  "billing.read",
  "billing.write",
  "analytics.read",
  "webhooks.write",
] as const;
