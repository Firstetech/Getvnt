import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson } from "@/lib/http";
import { oneOf, optionalStr } from "@/lib/validation";
import { createConversation, listConversations } from "@/lib/crm/conversations";
import { requireFeature } from "@/lib/entitlements";
import { audit } from "@/lib/audit";

const CHANNELS = ["website", "email", "whatsapp", "instagram", "facebook", "sms", "phone"] as const;

export async function GET() {
  try {
    const user = await requireUser();
    requirePermission(user, "conversations", "read");
    return json({ conversations: await listConversations(user.tenantId) });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "conversations", "write");
    await requireFeature(user.tenantId, "conversations");
    const body = await readJson<Record<string, unknown>>(request);
    const conversation = await createConversation(user.tenantId, {
      channel: oneOf(body.channel, CHANNELS, "channel", "website"),
      subject: optionalStr(body.subject, 200),
      leadId: body.leadId ? String(body.leadId) : null,
      contactId: body.contactId ? String(body.contactId) : null,
      assignedToId: body.assignedToId ? String(body.assignedToId) : user.id,
      aiHandled: body.aiHandled !== false,
    });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "conversation.created", entityType: "conversation", entityId: conversation.id });
    return json({ conversation }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
