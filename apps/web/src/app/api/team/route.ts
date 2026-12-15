import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json } from "@/lib/http";
import { ROLE_PERMISSIONS } from "@/lib/rbac";

export async function GET() {
  try {
    const user = await requireUser();
    requirePermission(user, "team", "read");
    const [users, invites] = await Promise.all([
      prisma.user.findMany({
        where: { tenantId: user.tenantId },
        orderBy: [{ role: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
          _count: { select: { ownedLeads: true, ownedDeals: true } },
        },
      }),
      prisma.invite.findMany({
        where: { tenantId: user.tenantId, acceptedAt: null, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: "desc" },
        select: { id: true, email: true, role: true, expiresAt: true, createdAt: true },
      }),
    ]);
    return json({ users, invites, rolePermissions: ROLE_PERMISSIONS });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
