import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { ApiError, errorResponse, json, readJson } from "@/lib/http";
import { str, num, oneOf, optionalStr, dateOrNull } from "@/lib/validation";
import { audit } from "@/lib/audit";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    requirePermission(user, "analytics", "write");
    const { id } = await params;
    const body = await readJson<Record<string, unknown>>(request);
    const title = optionalStr(body.title, 200);
    const type = body.type ? oneOf(body.type, ["revenue", "leads", "deals", "activities", "custom"] as const, "type") : undefined;
    const targetValue = body.targetValue !== undefined ? num(body.targetValue, "Target Value", { min: 0 }) : undefined;
    const period = body.period ? oneOf(body.period, ["weekly", "monthly", "quarterly", "yearly"] as const, "period") : undefined;
    const startDate = body.startDate ? new Date(String(body.startDate)) : undefined;
    const endDate = body.endDate ? new Date(String(body.endDate)) : undefined;
    const assigneeId = optionalStr(body.assigneeId) ?? undefined;
    const status = body.status ? oneOf(body.status, ["active", "completed", "cancelled", "archived"] as const, "status") : undefined;
    const currentValue = body.currentValue !== undefined ? num(body.currentValue, "Current Value", { min: 0 }) : undefined;

    const goal = await prisma.goal.findUnique({ where: { id } });
    if (!goal || goal.tenantId !== user.tenantId) {
      return errorResponse(new ApiError("Goal not found", 404));
    }

    const updated = await prisma.goal.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(type && { type }),
        ...(targetValue !== undefined && { targetValue }),
        ...(period && { period }),
        ...(startDate && { startDate }),
        ...(endDate && { endDate }),
        ...(assigneeId !== undefined && { assigneeId }),
        ...(status && { status }),
        ...(currentValue !== undefined && { currentValue }),
      },
    });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "goal.updated", entityType: "goal", entityId: goal.id });
    return json({ goal: updated });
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
    requirePermission(user, "analytics", "delete");
    const { id } = await params;

    const goal = await prisma.goal.findUnique({ where: { id } });
    if (!goal || goal.tenantId !== user.tenantId) {
      return errorResponse(new ApiError("Goal not found", 404));
    }

    await prisma.goal.delete({ where: { id } });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "goal.deleted", entityType: "goal", entityId: id });
    return json({ success: true });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";