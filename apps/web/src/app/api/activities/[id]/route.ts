import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { assertOwnership, requirePermission } from "@/lib/rbac";
import { errorResponse, json } from "@/lib/http";
import { audit } from "@/lib/audit";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "activities", "write");
    const { id } = await params;
    const existing = await prisma.activity.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!existing) return json({ error: "Activity not found" }, { status: 404 });
    assertOwnership(user, existing.ownerId);
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const activity = await prisma.activity.update({
      where: { id },
      data: {
        ...(body.subject !== undefined ? { subject: String(body.subject).slice(0, 200) } : {}),
        ...(body.description !== undefined ? { description: String(body.description).slice(0, 5000) } : {}),
        ...(body.outcome !== undefined ? { outcome: String(body.outcome).slice(0, 500) } : {}),
        ...(body.completedAt !== undefined ? { completedAt: body.completedAt ? new Date(String(body.completedAt)) : null } : {}),
      },
    });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "activity.updated", entityType: "activity", entityId: id });
    return json({ activity });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "activities", "delete");
    const { id } = await params;
    const existing = await prisma.activity.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!existing) return json({ error: "Activity not found" }, { status: 404 });
    assertOwnership(user, existing.ownerId);
    await prisma.activity.delete({ where: { id } });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "activity.deleted", entityType: "activity", entityId: id });
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
