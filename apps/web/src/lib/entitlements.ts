import { ApiError } from "./http";
import { prisma } from "./db";

export interface Entitlements {
  automations: boolean;
  ai: boolean;
  conversations: boolean;
  integrations: boolean;
  api: boolean;
  webhooks: boolean;
  analytics: boolean;
  [key: string]: boolean;
}

export interface PlanLimits {
  maxUsers: number;
  maxContacts: number;
  maxLeads: number;
  maxAutomations: number;
  maxAiRequests: number;
}

export const FREE_ENTITLEMENTS: Entitlements = {
  automations: false,
  ai: false,
  conversations: false,
  integrations: false,
  api: false,
  webhooks: false,
  analytics: true,
};

export function entitlementsFromPlan(plan: { entitlements?: unknown; features?: unknown } | null | undefined): Entitlements {
  if (!plan) return { ...FREE_ENTITLEMENTS };
  const raw =
    (plan.entitlements && typeof plan.entitlements === "object" ? plan.entitlements : null) ??
    (plan.features && typeof plan.features === "object" ? plan.features : null) ??
    {};
  return { ...FREE_ENTITLEMENTS, ...(raw as Record<string, boolean>) };
}

export async function getTenantContext(tenantId: string) {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    include: { plan: true, subscriptions: { where: { status: { in: ["active", "trialing"] } }, take: 1 } },
  });
  if (!tenant) throw new ApiError("Workspace not found", 404);
  if (tenant.status === "suspended" || tenant.status === "inactive") {
    throw new ApiError("This workspace is not active", 403);
  }
  const subscription = tenant.subscriptions[0] ?? null;
  if (subscription && subscription.currentPeriodEnd.getTime() < Date.now() && subscription.status === "active") {
    // Read-only grace behaviour is handled by callers; flag it for the API.
    (tenant as unknown as { subscriptionExpired?: boolean }).subscriptionExpired = true;
  }
  return {
    tenant,
    plan: tenant.plan,
    entitlements: entitlementsFromPlan(tenant.plan),
    limits: {
      maxUsers: tenant.plan?.maxUsers ?? 3,
      maxContacts: tenant.plan?.maxContacts ?? 500,
      maxLeads: tenant.plan?.maxLeads ?? 1000,
      maxAutomations: tenant.plan?.maxAutomations ?? 3,
      maxAiRequests: tenant.plan?.maxAiRequests ?? 200,
    } satisfies PlanLimits,
  };
}

export async function requireFeature(tenantId: string, feature: keyof Entitlements): Promise<void> {
  const ctx = await getTenantContext(tenantId);
  if (!ctx.entitlements[feature]) {
    throw new ApiError(`Your current plan does not include ${feature}. Upgrade to enable it.`, 402);
  }
}

export async function requireWithinLimit(tenantId: string, metric: "users" | "contacts" | "leads" | "automations"): Promise<void> {
  const ctx = await getTenantContext(tenantId);
  const limits = ctx.limits;
  let current = 0;
  if (metric === "users") current = await prisma.user.count({ where: { tenantId } });
  if (metric === "contacts") current = await prisma.contact.count({ where: { tenantId, archivedAt: null } });
  if (metric === "leads") current = await prisma.lead.count({ where: { tenantId, archivedAt: null } });
  if (metric === "automations") current = await prisma.automation.count({ where: { tenantId } });
  const limit =
    metric === "users" ? limits.maxUsers : metric === "contacts" ? limits.maxContacts : metric === "leads" ? limits.maxLeads : limits.maxAutomations;
  if (current >= limit) {
    throw new ApiError(`Plan limit reached: this plan allows ${limit} ${metric}. Upgrade to add more.`, 402);
  }
}

export function periodKey(date = new Date()): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export async function consumeAiRequest(tenantId: string, tokens = 0): Promise<void> {
  const ctx = await getTenantContext(tenantId);
  const period = periodKey();
  const usage = await prisma.aiUsage.upsert({
    where: { tenantId_period: { tenantId, period } },
    create: { tenantId, period, requests: 1, tokens },
    update: { requests: { increment: 1 }, tokens: { increment: tokens } },
  });
  if (usage.requests > ctx.limits.maxAiRequests) {
    throw new ApiError(`AI request limit reached for this period (${ctx.limits.maxAiRequests}).`, 402);
  }
}

export async function incrementUsage(tenantId: string, metric: string, by = 1): Promise<void> {
  const period = periodKey();
  await prisma.usageCounter.upsert({
    where: { tenantId_metric_period: { tenantId, metric, period } },
    create: { tenantId, metric, period, used: by },
    update: { used: { increment: by } },
  });
}

export async function getUsage(tenantId: string, metric: string, period = periodKey()): Promise<number> {
  const row = await prisma.usageCounter.findUnique({ where: { tenantId_metric_period: { tenantId, metric, period } } });
  return row?.used ?? 0;
}

export function subscriptionState(sub: { status: string; currentPeriodEnd: Date } | null): "active" | "expired" | "none" {
  if (!sub) return "none";
  if (sub.status === "active" && sub.currentPeriodEnd.getTime() < Date.now()) return "expired";
  if (["canceled", "unpaid"].includes(sub.status)) return "expired";
  return "active";
}
