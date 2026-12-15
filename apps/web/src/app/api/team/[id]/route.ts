import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ApiError, errorResponse, json, readJson } from "@/lib/http";
import { oneOf } from "@/lib/validation";
import { audit } from "@/lib/audit";

const ROLES = ["owner", "admin", "manager", "sales_rep", "support_rep"] as const;
const STATUSES = ["active", "invited", "suspended"] as const;

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    if (!["owner", "admin"].includes(user.role)) throw new ApiError("Only workspace owners and administrators can manage team members", 403);
    const { id } = await params;
    const target = await prisma.user.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!target) return json({ error: "User not found" }, { status: 404 });
    const body = await readJson<Record<string, unknown>>(request);

    if (id === user.id && body.status === "suspended") throw new ApiError("You cannot suspend your own account", 422);
    if (id === user.id && body.role && body.role !== user.role) throw new ApiError("You cannot change your own role", 422);

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(body.role !== undefined ? { role: oneOf(body.role, ROLES, "role") } : {}),
        ...(body.status !== undefined ? { status: oneOf(body.status, STATUSES, "status") } : {}),
        ...(body.firstName !== undefined ? { firstName: body.firstName ? String(body.firstName).slice(0, 80) : null } : {}),
        ...(body.lastName !== undefined ? { lastName: body.lastName ? String(body.lastName).slice(0, 80) : null } : {}),
      },
      select: { id: true, email: true, firstName: true, lastName: true, role: true, status: true },
    });
    if (body.status === "suspended") {
      await prisma.session.deleteMany({ where: { userId: id } });
    }
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "team.updated", entityType: "user", entityId: id, metadata: { role: updated.role, status: updated.status } });
    return json({ user: updated });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    if (!["owner", "admin"].includes(user.role)) throw new ApiError("Only workspace owners and administrators can manage team members", 403);
    const { id } = await params;
    if (id === user.id) throw new ApiError("You cannot remove your own account", 422);
    const target = await prisma.user.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!target) return json({ error: "User not found" }, { status: 404 });
    if (target.role === "owner") {
      const owners = await prisma.user.count({ where: { tenantId: user.tenantId, role: "owner", status: "active" } });
      if (owners <= 1) throw new ApiError("A workspace must keep at least one active owner", 422);
    }
    await prisma.user.update({ where: { id }, data: { status: "suspended" } });
    await prisma.session.deleteMany({ where: { userId: id } });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "team.suspended", entityType: "user", entityId: id });
    return json({ ok: true, suspended: true });
  } catch (err) {
    return errorResponse(err);
  }
}
