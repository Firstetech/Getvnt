import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { oneOf, optionalStr, str } from "@/lib/validation";
import { hashPassword } from "@/lib/crypto";
import { audit } from "@/lib/audit";
import { assertPasswordPolicy, getSecurityPolicy } from "@/lib/owner-config";

const ROLES = ["super_admin", "platform_admin", "support_admin", "billing_admin", "readonly"] as const;
const STATUSES = ["active", "suspended"] as const;

async function assertNotLastSuperAdmin(id: string) {
  const target = await prisma.owner.findUnique({ where: { id } });
  if (target?.role !== "super_admin") return;
  const remaining = await prisma.owner.count({ where: { role: "super_admin", status: "active", id: { not: id } } });
  if (remaining === 0) throw new ApiError("At least one active super administrator is required", 422);
}

export const PATCH = withOwner<{ params: Promise<{ id: string }> }>("owners:write", async ({ owner, request, ctx }) => {
  const { id } = await ctx.params;
  const existing = await prisma.owner.findUnique({ where: { id } });
  if (!existing) throw new ApiError("Owner not found", 404);
  const body = await readJson<Record<string, unknown>>(request);
  const role = body.role !== undefined ? oneOf(body.role, ROLES, "role") : undefined;
  const status = body.status !== undefined ? oneOf(body.status, STATUSES, "status") : undefined;

  if (id === owner.id && (status === "suspended" || (role && role !== existing.role))) {
    throw new ApiError("You cannot suspend or change the role of your own account", 422);
  }
  if ((role && role !== "super_admin") || status === "suspended") await assertNotLastSuperAdmin(id);

  const data: Record<string, unknown> = {};
  if (role) data.role = role;
  if (status) data.status = status;
  if (body.name !== undefined) data.name = optionalStr(body.name, 120);

  let passwordChanged = false;
  if (body.password !== undefined && body.password !== "") {
    const password = str(body.password, "Password", { min: 8, max: 200 });
    const policy = await getSecurityPolicy();
    assertPasswordPolicy(password, policy);
    data.passwordHash = await hashPassword(password);
    passwordChanged = true;
  }

  const updated = await prisma.owner.update({
    where: { id },
    data,
    select: { id: true, email: true, name: true, role: true, status: true, lastLoginAt: true },
  });

  if (status === "suspended" || passwordChanged) {
    await prisma.ownerSession.deleteMany({ where: { ownerId: id } });
  }
  await audit({
    actorType: "owner",
    actorId: owner.id,
    action: "owner_account.updated",
    entityType: "owner",
    entityId: id,
    metadata: { role: updated.role, status: updated.status, passwordChanged },
  });
  return json({ owner: updated });
});

export const DELETE = withOwner<{ params: Promise<{ id: string }> }>("owners:write", async ({ owner, ctx }) => {
  const { id } = await ctx.params;
  if (id === owner.id) throw new ApiError("You cannot delete your own account", 422);
  await assertNotLastSuperAdmin(id);
  const deleted = await prisma.owner.delete({ where: { id } }).catch(() => null);
  if (!deleted) throw new ApiError("Owner not found", 404);
  await audit({ actorType: "owner", actorId: owner.id, action: "owner_account.deleted", entityType: "owner", entityId: id, metadata: { email: deleted.email } });
  return json({ deleted: true });
});

export const dynamic = "force-dynamic";
