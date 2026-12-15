import { prisma } from "@/lib/db";
import { json } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { periodKey } from "@/lib/entitlements";

function monthKey(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export const GET = withOwner("analytics:read", async ({ request }) => {
  const url = new URL(request.url);
  const days = Math.min(Math.max(Number(url.searchParams.get("days") ?? 90), 7), 365);
  const since = new Date(Date.now() - days * 86400_000);

  const [tenants, users, leads, contacts, deals, conversations, automations, tickets, subscriptions, plans, usage, aiUsage] =
    await Promise.all([
      prisma.tenant.findMany({ select: { id: true, name: true, slug: true, status: true, createdAt: true, planId: true } }),
      prisma.user.findMany({ select: { id: true, tenantId: true, createdAt: true, status: true } }),
      prisma.lead.count({ where: { createdAt: { gte: since }, archivedAt: null } }),
      prisma.contact.count({ where: { createdAt: { gte: since }, archivedAt: null } }),
      prisma.deal.findMany({ where: { archivedAt: null }, select: { id: true, value: true, createdAt: true, stage: { select: { isClosedWon: true, isClosedLost: true } } } }),
      prisma.conversation.count({ where: { createdAt: { gte: since } } }),
      prisma.automation.count(),
      prisma.supportTicket.count({ where: { createdAt: { gte: since } } }),
      prisma.subscription.findMany({ where: { status: { in: ["active", "trialing"] } }, include: { plan: { select: { price: true, currency: true } } } }),
      prisma.plan.findMany({ select: { id: true, key: true, name: true, price: true }, orderBy: { sortOrder: "asc" } }),
      prisma.usageCounter.findMany({ select: { tenantId: true, metric: true, used: true, period: true } }),
      prisma.aiUsage.findMany({ where: { period: periodKey() }, select: { requests: true, tokens: true, cost: true } }),
    ]);

  // Tenant signups by month over the window.
  const signups = new Map<string, number>();
  for (let i = days; i >= 0; i -= 1) {
    signups.set(monthKey(new Date(Date.now() - i * 86400_000)), 0);
  }
  for (const t of tenants) {
    const key = monthKey(t.createdAt);
    if (signups.has(key)) signups.set(key, (signups.get(key) ?? 0) + 1);
  }

  const planCounts = new Map<string, number>();
  for (const t of tenants) planCounts.set(t.planId ?? "none", (planCounts.get(t.planId ?? "none") ?? 0) + 1);

  const tenantLeadCounts = await prisma.lead.groupBy({
    by: ["tenantId"],
    where: { archivedAt: null },
    _count: { _all: true },
    orderBy: { _count: { tenantId: "desc" } },
    take: 10,
  });
  const tenantNames = new Map(tenants.map((t) => [t.id, t.name]));

  const pipeline = deals.filter((d) => !d.stage?.isClosedWon && !d.stage?.isClosedLost).reduce((s, d) => s + Number(d.value), 0);
  const won = deals.filter((d) => d.stage?.isClosedWon).reduce((s, d) => s + Number(d.value), 0);
  const lost = deals.filter((d) => d.stage?.isClosedLost).reduce((s, d) => s + Number(d.value), 0);
  const mrr = subscriptions.reduce((s, sub) => s + Number(sub.plan.price), 0);

  return json({
    windowDays: days,
    totals: {
      tenants: tenants.length,
      activeTenants: tenants.filter((t) => t.status === "active").length,
      users: users.length,
      newLeads: leads,
      newContacts: contacts,
      newConversations: conversations,
      automations,
      newTickets: tickets,
      pipeline,
      won,
      lost,
      mrr,
      arr: mrr * 12,
      aiRequests: aiUsage.reduce((s, u) => s + u.requests, 0),
      aiTokens: aiUsage.reduce((s, u) => s + u.tokens, 0),
      aiCost: aiUsage.reduce((s, u) => s + Number(u.cost), 0),
    },
    signups: [...signups.entries()].map(([month, count]) => ({ month, count })),
    planDistribution: plans.map((p) => ({ ...p, price: Number(p.price), tenants: planCounts.get(p.id) ?? 0 })),
    statusDistribution: Object.entries(
      tenants.reduce<Record<string, number>>((acc, t) => {
        acc[t.status] = (acc[t.status] ?? 0) + 1;
        return acc;
      }, {}),
    ).map(([status, count]) => ({ status, count })),
    topTenants: tenantLeadCounts.map((row) => ({ tenantId: row.tenantId, name: tenantNames.get(row.tenantId) ?? "—", leads: row._count._all })),
    usageByMetric: Object.entries(
      usage.reduce<Record<string, number>>((acc, row) => {
        acc[row.metric] = (acc[row.metric] ?? 0) + Number(row.used);
        return acc;
      }, {}),
    ).map(([metric, value]) => ({ metric, value })),
  });
});

export const dynamic = "force-dynamic";
