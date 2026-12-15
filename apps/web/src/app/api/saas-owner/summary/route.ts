import { prisma } from "@/lib/db";
import { json } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { ensureDefaultPlans } from "@/lib/plans";
import { periodKey } from "@/lib/entitlements";

export const GET = withOwner("overview:read", async () => {
  await ensureDefaultPlans();
  const since30d = new Date(Date.now() - 30 * 86400_000);
  const since24h = new Date(Date.now() - 86400_000);

  const [
    tenants,
    users,
    leads,
    contacts,
    deals,
    subscriptions,
    plans,
    recentTenants,
    recentAudit,
    tenantsByStatus,
    newTenants,
    automations,
    automationRuns24h,
    failedRuns24h,
    openTickets,
    integrationsConnected,
    aiThisMonth,
    pendingInvoices,
  ] = await Promise.all([
    prisma.tenant.count(),
    prisma.user.count(),
    prisma.lead.count({ where: { archivedAt: null } }),
    prisma.contact.count({ where: { archivedAt: null } }),
    prisma.deal.findMany({ where: { archivedAt: null }, select: { value: true, stage: { select: { isClosedWon: true, isClosedLost: true } } } }),
    prisma.subscription.findMany({ where: { status: { in: ["active", "trialing"] } }, include: { plan: true } }),
    prisma.plan.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { tenants: true, subscriptions: true } } } }),
    prisma.tenant.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { plan: true, _count: { select: { users: true, leads: true } } } }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 12 }),
    prisma.tenant.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.tenant.count({ where: { createdAt: { gte: since30d } } }),
    prisma.automation.count(),
    prisma.automationRun.count({ where: { createdAt: { gte: since24h } } }),
    prisma.automationRun.count({ where: { createdAt: { gte: since24h }, status: "failed" } }),
    prisma.supportTicket.count({ where: { status: { in: ["open", "pending"] } } }),
    prisma.integration.count({ where: { status: "connected", isActive: true } }),
    prisma.aiUsage.aggregate({ where: { period: periodKey() }, _sum: { requests: true, tokens: true } }),
    prisma.invoice.count({ where: { status: { in: ["open", "draft"] } } }),
  ]);

  const mrr = subscriptions.reduce((sum, s) => sum + Number(s.plan.price), 0);
  const pipelineValue = deals.filter((d) => !d.stage?.isClosedWon && !d.stage?.isClosedLost).reduce((sum, d) => sum + Number(d.value), 0);
  const wonRevenue = deals.filter((d) => d.stage?.isClosedWon).reduce((sum, d) => sum + Number(d.value), 0);
  const statusCounts = Object.fromEntries(tenantsByStatus.map((row) => [row.status, row._count._all]));

  return json({
    totals: {
      tenants,
      users,
      leads,
      contacts,
      activeSubscriptions: subscriptions.length,
      mrr,
      arr: mrr * 12,
      pipelineValue,
      wonRevenue,
      newTenants30d: newTenants,
      suspendedTenants: statusCounts.suspended ?? 0,
      trialTenants: statusCounts.trial ?? 0,
      automations,
      automationRuns24h,
      failedRuns24h,
      openTickets,
      integrationsConnected,
      aiRequestsThisMonth: aiThisMonth._sum.requests ?? 0,
      aiTokensThisMonth: aiThisMonth._sum.tokens ?? 0,
      pendingInvoices,
    },
    tenantsByStatus: statusCounts,
    plans: plans.map((p) => ({
      id: p.id,
      key: p.key,
      name: p.name,
      price: Number(p.price),
      currency: p.currency,
      interval: p.interval,
      tenants: p._count.tenants,
      subscriptions: p._count.subscriptions,
      maxUsers: p.maxUsers,
      maxContacts: p.maxContacts,
      maxLeads: p.maxLeads,
      maxAutomations: p.maxAutomations,
      maxAiRequests: p.maxAiRequests,
      isActive: p.isActive,
    })),
    recentTenants,
    recentAudit,
  });
});

export const dynamic = "force-dynamic";
