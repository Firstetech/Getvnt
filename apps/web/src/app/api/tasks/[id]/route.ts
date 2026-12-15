import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { assertOwnership, requirePermission } from "@/lib/rbac";
import { errorResponse, json } from "@/lib/http";
import { dateOrNull, oneOf, optionalStr, str } from "@/lib/validation";
import { dispatchAutomation } from "@/lib/automation/dispatch";
import { audit } from "@/lib/audit";

const PRIORITIES = ["low", "medium", "high", "urgent"] as const;
const STATUSES = ["open", "in_progress", "completed", "cancelled"] as const;

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "tasks", "write");
    const { id } = await params;
    const existing = await prisma.task.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!existing) return json({ error: "Task not found" }, { status: 404 });
    assertOwnership(user, existing.assigneeId);
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const status = body.status !== undefined ? oneOf(body.status, STATUSES, "status") : undefined;
    const task = await prisma.task.update({
      where: { id },
      data: {
        ...(body.title !== undefined ? { title: str(body.title, "Task title", { min: 1, max: 200 }) } : {}),
        ...(body.description !== undefined ? { description: optionalStr(body.description, 5000) } : {}),
        ...(body.dueDate !== undefined ? { dueDate: dateOrNull(body.dueDate, "dueDate") } : {}),
        ...(body.reminderAt !== undefined ? { reminderAt: dateOrNull(body.reminderAt, "reminderAt") } : {}),
        ...(body.priority !== undefined ? { priority: oneOf(body.priority, PRIORITIES, "priority") } : {}),
        ...(status ? { status } : {}),
        ...(status === "completed" ? { completedAt: new Date() } : {}),
        ...(status && status !== "completed" ? { completedAt: null } : {}),
        ...(body.assigneeId !== undefined ? { assigneeId: body.assigneeId ? String(body.assigneeId) : null } : {}),
      },
    });
    if (status === "completed" && existing.status !== "completed") {
      await dispatchAutomation({
        tenantId: user.tenantId,
        event: "task.completed",
        entityType: "task",
        entityId: task.id,
        dedupeKey: `completed-${task.id}`,
        payload: { task: { ...task, dueDate: task.dueDate?.toISOString() ?? null } },
      });
    }
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "task.updated", entityType: "task", entityId: id });
    return json({ task });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "tasks", "delete");
    const { id } = await params;
    const existing = await prisma.task.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!existing) return json({ error: "Task not found" }, { status: 404 });
    assertOwnership(user, existing.assigneeId);
    await prisma.task.delete({ where: { id } });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "task.deleted", entityType: "task", entityId: id });
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
