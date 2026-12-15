import { prisma } from "@/lib/db";
import { json } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { AUTOMATION_TEMPLATES } from "@/lib/automation/templates";

export const GET = withOwner("automations:read", async ({ request }) => {
  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  const tenantId = url.searchParams.get("tenantId") || undefined;
  const automations = await prisma.automation.findMany({
    where: {
      ...(tenantId ? { tenantId } : {}),
      ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 300,
    include: {
      tenant: { select: { id: true, name: true, slug: true, status: true } },
      _count: { select: { runs: true } },
      runs: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true, status: true, createdAt: true } },
    },
  });
  const [total, active, runs24h, failed24h] = await Promise.all([
    prisma.automation.count(),
    prisma.automation.count({ where: { isActive: true } }),
    prisma.automationRun.count({ where: { createdAt: { gte: new Date(Date.now() - 86400_000) } } }),
    prisma.automationRun.count({ where: { createdAt: { gte: new Date(Date.now() - 86400_000) }, status: "failed" } }),
  ]);
  return json({
    automations: automations.map((a) => ({
      id: a.id,
      name: a.name,
      trigger: a.trigger,
      isActive: a.isActive,
      tenant: a.tenant,
      runCount: a._count.runs,
      lastRun: a.runs[0] ?? null,
      createdAt: a.createdAt,
    })),
    totals: { total, active, runs24h, failed24h },
    templateCount: AUTOMATION_TEMPLATES.length,
  });
});

export const dynamic = "force-dynamic";
