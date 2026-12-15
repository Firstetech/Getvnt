import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { oneOf, optionalStr } from "@/lib/validation";
import { assignPlan } from "@/lib/billing";
import { audit } from "@/lib/audit";
import { dispatchPlatformEvent } from "@/lib/platform-webhooks";

const STATUSES = ["active", "trial", "suspended", "inactive"] as const;

export const GET = withOwner<{ params: Promise<{ id: string }> }>("tenants:read", async ({ ctx }) => {
  const { id } = await ctx.params;
  const tenant = await prisma.tenant.findUnique({
    where: { id },
    include: {
      plan: true,
      subscriptions: { orderBy: { createdAt: "desc" }, include: { plan: true } },
      invoices: { orderBy: { createdAt: "desc" }, take: 20 },
      users: { select: { id: true, email: true, firstName: true, lastName: true, role: true, status: true, lastLoginAt: true } },
      aiUsage: { orderBy: { period: "desc" }, take: 6 },
      integrations: { select: { id: true, provider: true, status: true, isActive: true, lastSyncAt: true } },
      deployments: { select: { id: true, name: true, status: true, mode: true, region: true } },
      _count: { select: { leads: true, contacts: true, deals: true, automations: true, conversations: true, supportTickets: true } },
    },
  });
  if (!tenant) throw new ApiError("Tenant not found", 404);
  const [audit, usageCounters, automationRuns] = await Promise.all([
    prisma.auditLog.findMany({ where: { tenantId: id }, orderBy: { createdAt: "desc" }, take: 10 }),
    prisma.usageCounter.findMany({ where: { tenantId: id }, orderBy: { period: "desc" }, take: 20 }),
    prisma.automationRun.findMany({ where: { tenantId: id }, orderBy: { createdAt: "desc" }, take: 10, select: { id: true, status: true, createdAt: true, automationId: true } }),
  ]);
  return json({ tenant, audit, usageCounters, automationRuns });
});

export const PATCH = withOwner<{ params: Promise<{ id: string }> }>("tenants:write", async ({ owner, request, ctx }) => {
  const { id } = await ctx.params;
  const tenant = await prisma.tenant.findUnique({ where: { id } });
  if (!tenant) throw new ApiError("Tenant not found", 404);
  const body = await readJson<Record<string, unknown>>(request);

  let planChanged = false;
  if (body.planId) {
    const plan = await prisma.plan.findUnique({ where: { id: String(body.planId) } });
    if (!plan) throw new ApiError("Plan not found", 404);
    if (!plan.isActive && plan.id !== tenant.planId) throw new ApiError("This plan is not available", 422);
    await assignPlan(id, plan.id, Number(body.planDays ?? (plan.interval === "yearly" ? 365 : 30)));
    planChanged = true;
  }

  const nextStatus = body.status !== undefined ? oneOf(body.status, STATUSES, "status") : undefined;
  const updated = await prisma.tenant.update({
    where: { id },
    data: {
      ...(nextStatus ? { status: nextStatus } : {}),
      ...(body.name !== undefined ? { name: String(body.name).slice(0, 120) } : {}),
      ...(body.isDemo !== undefined ? { isDemo: Boolean(body.isDemo) } : {}),
      ...(body.timezone !== undefined ? { timezone: optionalStr(body.timezone, 60) ?? "UTC" } : {}),
      ...(body.currency !== undefined ? { currency: (optionalStr(body.currency, 3) ?? "USD").toUpperCase() } : {}),
      ...(body.domain !== undefined ? { domain: optionalStr(body.domain, 160) } : {}),
    },
    include: { plan: true },
  });

  // Suspended tenants must lose active sessions immediately.
  if (nextStatus === "suspended" || nextStatus === "inactive") {
    await prisma.session.deleteMany({ where: { user: { tenantId: id } } });
  }

  await audit({
    actorType: "owner",
    actorId: owner.id,
    action: "tenant.updated",
    entityType: "tenant",
    entityId: id,
    metadata: {
      status: updated.status,
      previousStatus: tenant.status,
      planId: updated.planId,
      reason: optionalStr(body.reason, 500) ?? undefined,
    },
  });

  if (nextStatus && nextStatus !== tenant.status) {
    const event = nextStatus === "suspended" ? "tenant.suspended" : nextStatus === "active" ? "tenant.reactivated" : null;
    if (event) await dispatchPlatformEvent(event, { tenantId: id, name: updated.name, status: nextStatus });
  }
  if (planChanged) await dispatchPlatformEvent("plan.changed", { tenantId: id, planId: updated.planId });

  return json({ tenant: updated });
});

export const dynamic = "force-dynamic";
