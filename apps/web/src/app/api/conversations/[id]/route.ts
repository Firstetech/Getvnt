import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json } from "@/lib/http";
import { closeConversation, getConversation } from "@/lib/crm/conversations";
import { audit } from "@/lib/audit";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "conversations", "read");
    const { id } = await params;
    const conversation = await getConversation(user.tenantId, id);
    return json({ conversation });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "conversations", "write");
    const { id } = await params;
    const existing = await prisma.conversation.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!existing) return json({ error: "Conversation not found" }, { status: 404 });
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    if (body.status === "closed") {
      await closeConversation(user.tenantId, id);
    } else {
      await prisma.conversation.update({
        where: { id },
        data: {
          ...(body.status !== undefined ? { status: String(body.status) as "open" } : {}),
          ...(body.priority !== undefined ? { priority: String(body.priority).slice(0, 20) } : {}),
          ...(body.assignedToId !== undefined ? { assignedToId: body.assignedToId ? String(body.assignedToId) : null } : {}),
          ...(body.aiHandled !== undefined ? { aiHandled: Boolean(body.aiHandled) } : {}),
          ...(body.subject !== undefined ? { subject: String(body.subject).slice(0, 200) } : {}),
        },
      });
    }
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "conversation.updated", entityType: "conversation", entityId: id });
    return json({ conversation: await getConversation(user.tenantId, id) });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "conversations", "delete");
    const { id } = await params;
    const result = await prisma.conversation.updateMany({ where: { id, tenantId: user.tenantId }, data: { status: "archived" } });
    if (!result.count) return json({ error: "Conversation not found" }, { status: 404 });
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
