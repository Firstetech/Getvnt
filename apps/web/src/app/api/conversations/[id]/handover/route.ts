import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson } from "@/lib/http";
import { handoverConversation } from "@/lib/crm/conversations";
import { audit } from "@/lib/audit";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "conversations", "write");
    const { id } = await params;
    const body = await readJson<Record<string, unknown>>(request).catch(() => ({}) as Record<string, unknown>);
    const conversation = await handoverConversation(user.tenantId, id, body.userId ? String(body.userId) : user.id);
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "conversation.handover", entityType: "conversation", entityId: id });
    return json({ conversation });
  } catch (err) {
    return errorResponse(err);
  }
}
