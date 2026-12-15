import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson } from "@/lib/http";
import { str, optionalStr } from "@/lib/validation";
import { audit } from "@/lib/audit";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    requirePermission(user, "settings", "write");
    const { id } = await params;
    const body = await readJson<Record<string, unknown>>(request);
    const name = optionalStr(body.name, 100);
    const permissions = body.permissions as Record<string, string[]> | undefined;

    const role = await prisma.tenantRole.findUnique({ where: { id } });
    if (!role || role.tenantId !== user.tenantId) {
      return errorResponse(new Error("Role not found"), 404);
    }
    if (role.isSystem) {
      return errorResponse(new Error("Cannot modify system roles"), 403);
    }

    const updated = await prisma.tenantRole.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(permissions !== undefined && { permissions }),
      },
    });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "role.updated", entityType: "tenant_role", entityId: role.id });
    return json({ role: updated });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    requirePermission(user, "settings", "write");
    const { id } = await params;

    const role = await prisma.tenantRole.findUnique({ where: { id } });
    if (!role || role.tenantId !== user.tenantId) {
      return errorResponse(new Error("Role not found"), 404);
    }
    if (role.isSystem) {
      return errorResponse(new Error("Cannot delete system roles"), 403);
    }

    const userCount = await prisma.user.count({ where: { customRoleId: id } });
    if (userCount > 0) {
      return errorResponse(new Error("Cannot delete role assigned to users"), 409);
    }

    await prisma.tenantRole.delete({ where: { id } });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "role.deleted", entityType: "tenant_role", entityId: id });
    return json({ success: true });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";