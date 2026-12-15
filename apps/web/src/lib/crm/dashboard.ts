import { prisma } from "@/lib/db";

export interface DashboardMetrics {
  totals: {
    contacts: number;
    companies: number;
    leads: number;
    newLeads: number;
    qualifiedLeads: number;
    convertedLeads: number;
    lostLeads: number;
    openDeals: number;
    closedDeals: number;
    lostDeals: number;
    pipelineValue: number;
    wonRevenue: number;
    conversionRate: number;
    tasksDue: number;
    overdueTasks: number;
  };
  recentActivities: unknown[];
  upcomingTasks: unknown[];
  automationSummary: { runs24h: number; completed: number; failed: number; pending: number; activeAutomations: number };
  leadsBySource: { source: string; count: number }[];
  leadsByStatus: { status: string; count: number }[];
  dealsByStage: { stage: string; count: number; value: number }[];
  recentLeads: unknown[];
}

export async function getDashboardMetrics(tenantId: string): Promise<DashboardMetrics> {
  const now = new Date();
  const since24h = new Date(now.getTime() - 86400_000);
  const next7d = new Date(now.getTime() + 7 * 86400_000);

  const [
    contacts,
    companies,
    leads,
    newLeads,
    qualifiedLeads,
    convertedLeads,
    lostLeads,
    openDeals,
    closedDeals,
    lostDeals,
    openDealValues,
    wonDeals,
    tasksDue,
    overdueTasks,
    recentActivities,
    upcomingTasks,
    runGroups,
    activeAutomations,
    bySource,
    byStatus,
    stageRows,
    recentLeads,
  ] = await Promise.all([
    prisma.contact.count({ where: { tenantId, archivedAt: null } }),
    prisma.company.count({ where: { tenantId, archivedAt: null } }),
    prisma.lead.count({ where: { tenantId, archivedAt: null } }),
    prisma.lead.count({ where: { tenantId, archivedAt: null, leadStatus: "new" } }),
    prisma.lead.count({ where: { tenantId, archivedAt: null, leadStatus: "qualified" } }),
    prisma.lead.count({ where: { tenantId, archivedAt: null, leadStatus: "converted" } }),
    prisma.lead.count({ where: { tenantId, archivedAt: null, leadStatus: "lost" } }),
    prisma.deal.count({ where: { tenantId, archivedAt: null, stage: { isClosedWon: false, isClosedLost: false } } }),
    prisma.deal.count({ where: { tenantId, archivedAt: null, stage: { isClosedWon: true } } }),
    prisma.deal.count({ where: { tenantId, archivedAt: null, stage: { isClosedLost: true } } }),
    prisma.deal.findMany({ where: { tenantId, archivedAt: null, stage: { isClosedWon: false, isClosedLost: false } }, select: { value: true } }),
    prisma.deal.findMany({ where: { tenantId, archivedAt: null, stage: { isClosedWon: true } }, select: { value: true, closedAt: true } }),
    prisma.task.count({ where: { tenantId, status: { in: ["open", "in_progress"] }, dueDate: { gte: now, lte: next7d } } }),
    prisma.task.count({ where: { tenantId, status: { in: ["open", "in_progress"] }, dueDate: { lt: now } } }),
    prisma.activity.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.task.findMany({
      where: { tenantId, status: { in: ["open", "in_progress"] } },
      orderBy: { dueDate: "asc" },
      take: 6,
      include: { assignee: { select: { firstName: true, lastName: true } } },
    }),
    prisma.automationRun.groupBy({ by: ["status"], where: { tenantId, createdAt: { gte: since24h } }, _count: { _all: true } }),
    prisma.automation.count({ where: { tenantId, isActive: true, isPaused: false } }),
    prisma.lead.groupBy({ by: ["leadSource"], where: { tenantId, archivedAt: null }, _count: { _all: true } }),
    prisma.lead.groupBy({ by: ["leadStatus"], where: { tenantId, archivedAt: null }, _count: { _all: true } }),
    prisma.deal.groupBy({ by: ["stageId"], where: { tenantId, archivedAt: null }, _count: { _all: true }, _sum: { value: true } }),
    prisma.lead.findMany({ where: { tenantId, archivedAt: null }, orderBy: { createdAt: "desc" }, take: 6 }),
  ]);

  const stageIds = stageRows.map((s) => s.stageId).filter((v): v is string => Boolean(v));
  const stages = stageIds.length ? await prisma.pipelineStage.findMany({ where: { id: { in: stageIds } }, select: { id: true, name: true } }) : [];
  const stageName = new Map(stages.map((s) => [s.id, s.name]));

  const pipelineValue = openDealValues.reduce((sum, d) => sum + Number(d.value), 0);
  const wonRevenue = wonDeals.reduce((sum, d) => sum + Number(d.value), 0);
  const conversionRate = leads > 0 ? Math.round((convertedLeads / leads) * 1000) / 10 : 0;

  const summary = { runs24h: 0, completed: 0, failed: 0, pending: 0, activeAutomations };
  for (const group of runGroups) {
    const count = group._count._all;
    summary.runs24h += count;
    if (group.status === "completed") summary.completed = count;
    if (group.status === "failed") summary.failed = count;
    if (group.status === "pending" || group.status === "running") summary.pending += count;
  }

  return {
    totals: {
      contacts,
      companies,
      leads,
      newLeads,
      qualifiedLeads,
      convertedLeads,
      lostLeads,
      openDeals,
      closedDeals,
      lostDeals,
      pipelineValue,
      wonRevenue,
      conversionRate,
      tasksDue,
      overdueTasks,
    },
    recentActivities,
    upcomingTasks,
    automationSummary: summary,
    leadsBySource: bySource.map((s) => ({ source: s.leadSource, count: s._count._all })),
    leadsByStatus: byStatus.map((s) => ({ status: s.leadStatus, count: s._count._all })),
    dealsByStage: stageRows.map((s) => ({ stage: s.stageId ? stageName.get(s.stageId) ?? "Unknown" : "Unassigned", count: s._count._all, value: Number(s._sum.value ?? 0) })),
    recentLeads,
  };
}

export async function getAnalytics(tenantId: string, days = 30) {
  const since = new Date(Date.now() - days * 86400_000);
  const [leads, deals, won, activities, tasksCompleted, sources, owners] = await Promise.all([
    prisma.lead.findMany({ where: { tenantId, archivedAt: null, createdAt: { gte: since } }, select: { createdAt: true, leadStatus: true, leadSource: true } }),
    prisma.deal.findMany({ where: { tenantId, archivedAt: null }, select: { value: true, stage: { select: { isClosedWon: true, isClosedLost: true } } } }),
    prisma.deal.findMany({ where: { tenantId, archivedAt: null, stage: { isClosedWon: true }, closedAt: { gte: since } }, select: { value: true, closedAt: true } }),
    prisma.activity.count({ where: { tenantId, createdAt: { gte: since } } }),
    prisma.task.count({ where: { tenantId, status: "completed", completedAt: { gte: since } } }),
    prisma.lead.groupBy({ by: ["leadSource"], where: { tenantId, archivedAt: null }, _count: { _all: true } }),
    prisma.user.findMany({ where: { tenantId, status: "active" }, select: { id: true, firstName: true, lastName: true, _count: { select: { ownedLeads: true, ownedDeals: true } } } }),
  ]);

  const dayMap = new Map<string, { date: string; leads: number; won: number; revenue: number }>();
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(Date.now() - i * 86400_000);
    const key = d.toISOString().slice(0, 10);
    dayMap.set(key, { date: key, leads: 0, won: 0, revenue: 0 });
  }
  for (const lead of leads) {
    const key = lead.createdAt.toISOString().slice(0, 10);
    const row = dayMap.get(key);
    if (row) row.leads += 1;
  }
  for (const deal of won) {
    if (!deal.closedAt) continue;
    const key = deal.closedAt.toISOString().slice(0, 10);
    const row = dayMap.get(key);
    if (row) {
      row.won += 1;
      row.revenue += Number(deal.value);
    }
  }

  const pipelineValue = deals.filter((d) => !d.stage?.isClosedWon && !d.stage?.isClosedLost).reduce((s, d) => s + Number(d.value), 0);

  return {
    rangeDays: days,
    totals: {
      leads: leads.length,
      pipelineValue,
      wonRevenue: won.reduce((s, d) => s + Number(d.value), 0),
      wonDeals: won.length,
      activities,
      tasksCompleted,
      conversionRate: leads.length ? Math.round((won.length / leads.length) * 1000) / 10 : 0,
    },
    sources: sources.map((s) => ({ source: s.leadSource, count: s._count._all })),
    owners: owners.map((o) => ({ id: o.id, name: [o.firstName, o.lastName].filter(Boolean).join(" ") || "Unnamed", leads: o._count.ownedLeads, deals: o._count.ownedDeals })),
    series: Array.from(dayMap.values()),
  };
}
