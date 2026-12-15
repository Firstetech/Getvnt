import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { oneOf, optionalStr } from "@/lib/validation";
import { audit } from "@/lib/audit";

const STATUSES = ["active", "suspended"] as const;

export const GET = withOwner("users:read", async ({ request }) => {
  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  const status = url.searchParams.get("status");
  const tenantId = url.searchParams.get("tenantId");
  const users = await prisma.user.findMany({
    where: {
      ...(status ? { status: status as "active" } : {}),
      ...(tenantId ? { tenantId } : {}),
      ...(q
        ? {
            OR: [
              { email: { contains: q, mode: "insensitive" } },
              { firstName: { contains: q, mode: "insensitive" } },
              { lastName: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 300,
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      status: true,
      lastLoginAt: true,
      createdAt: true,
      tenant: { select: { id: true, name: true, slug: true, status: true } },
      _count: { select: { sessions: true } },
    },
  });
  const [total, active, suspended] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { status: "active" } }),
    prisma.user.count({ where: { status: "suspended" } }),
  ]);
  return json({ users, totals: { total, active, suspended } });
});

export const dynamic = "force-dynamic";
