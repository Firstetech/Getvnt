import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { oneOf } from "@/lib/validation";
import { audit } from "@/lib/audit";

const STATUSES = ["active", "suspended"] as const;

export const GET = withOwner<{ params: Promise<{ id: string }> }>("users:read", async ({ ctx }) => {
  const { id } = await ctx.params;
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      tenant: { select: { id: true, name: true, slug: true, status: true } },
      _count: { select: { sessions: true } },
    },
  });
  if (!user) throw new ApiError("User not found", 404);
  return json({ user });
});

export const PATCH = withOwner<{ params: Promise<{ id: string }> }>("users:write", async ({ owner, request, ctx }) => {
  const { id } = await ctx.params;
  const user = await prisma.user.findUnique({ where: { id }, include: { tenant: true } });
  if (!user) throw new ApiError("User not found", 404);
  const body = await readJson<Record<string, unknown>>(request);

  const status = body.status !== undefined ? oneOf(body.status, STATUSES, "status") : undefined;
  const updated = await prisma.user.update({
    where: { id },
    data: {
      ...(status ? { status } : {}),
      ...(body.firstName !== undefined ? { firstName: String(body.firstName).slice(0, 80) } : {}),
      ...(body.lastName !== undefined ? { lastName: String(body.lastName).slice(0, 80) } : {}),
    },
    select: { id: true, email: true, status: true, role: true, tenantId: true },
  });

  // Suspension revokes live sessions immediately.
  if (status === "suspended") {
    await prisma.session.deleteMany({ where: { userId: id } });
  }

  await audit({
    actorType: "owner",
    actorId: owner.id,
    action: status === "suspended" ? "tenant_user.suspended" : "tenant_user.updated",
    entityType: "user",
    entityId: id,
    tenantId: user.tenantId,
    metadata: { email: user.email, tenant: user.tenant.name, status: updated.status },
  });
  return json({ user: updated });
});

export const dynamic = "force-dynamic";
