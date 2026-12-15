import { prisma } from "@/lib/db";
import { json } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";

export const GET = withOwner("audit:read", async ({ request }) => {
  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  const action = url.searchParams.get("action")?.trim();
  const actorType = url.searchParams.get("actorType")?.trim();
  const tenantId = url.searchParams.get("tenantId")?.trim();
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 100), 1), 300);
  const page = Math.max(Number(url.searchParams.get("page") ?? 1), 1);

  const where = {
    ...(action ? { action: { contains: action, mode: "insensitive" as const } } : {}),
    ...(actorType ? { actorType } : {}),
    ...(tenantId ? { tenantId } : {}),
    ...(q
      ? {
          OR: [
            { action: { contains: q, mode: "insensitive" as const } },
            { entityType: { contains: q, mode: "insensitive" as const } },
            { entityId: { contains: q, mode: "insensitive" as const } },
            { actorId: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.auditLog.count({ where }),
  ]);

  return json({
    logs,
    total,
    page,
    pageSize: limit,
    actions: [...new Set(logs.map((l) => l.action))].sort(),
  });
});

export const dynamic = "force-dynamic";
