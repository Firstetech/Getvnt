import { prisma } from "@/lib/db";
import { ApiError, errorResponse, json } from "@/lib/http";
import { findIntegrationByCredential } from "@/lib/integrations";
import { addMessage, createConversation } from "@/lib/crm/conversations";
import { createLead } from "@/lib/crm/leads";
import { verifyMetaSignature } from "@/lib/webhooks";
import { getAiConfig } from "@/lib/ai";
import { answerQuestion } from "@/lib/ai";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token") ?? "";
  const challenge = url.searchParams.get("hub.challenge") ?? "";
  if (mode !== "subscribe") return json({ error: "Unsupported verification mode" }, { status: 400 });
  if (!token) return json({ error: "Missing verify token" }, { status: 400 });
  const match = await findIntegrationByCredential(["whatsapp"], "verifyToken", token);
  if (!match) return json({ error: "Verification failed" }, { status: 403 });
  return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
}

export async function POST(request: Request) {
  try {
    const raw = await request.text();
    const body = JSON.parse(raw) as {
      entry?: { changes?: { value?: { metadata?: { phone_number_id?: string }; messages?: { from?: string; id?: string; text?: { body?: string }; type?: string }[]; contacts?: { profile?: { name?: string } }[] } }[] }[];
    };

    for (const entry of body.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const value = change.value;
        const phoneNumberId = value?.metadata?.phone_number_id;
        if (!phoneNumberId) continue;
        const match = await findIntegrationByCredential(["whatsapp"], "phoneNumberId", phoneNumberId);
        if (!match) continue;
        const appSecret = String(match.config.appSecret ?? "");
        if (!appSecret) throw new ApiError("WhatsApp app secret is not configured; refusing unsigned webhook", 503);
        if (!verifyMetaSignature(raw, request.headers.get("x-hub-signature-256"), appSecret)) {
          throw new ApiError("Invalid WhatsApp signature", 401);
        }

        for (const message of value?.messages ?? []) {
          if (message.type && message.type !== "text") continue;
          const from = message.from;
          const text = message.text?.body?.trim();
          if (!from || !text) continue;
          const displayName = value?.contacts?.[0]?.profile?.name ?? from;

          let lead = await prisma.lead.findFirst({ where: { tenantId: match.tenantId, phone: from, archivedAt: null } });
          if (!lead) {
            const created = await createLead(match.tenantId, {
              fullName: displayName,
              email: `${from}@whatsapp.local`,
              phone: from,
              leadSource: "whatsapp",
              leadStatus: "new",
              notes: text,
              metadata: { whatsappId: message.id ?? null },
            });
            lead = created.lead;
          }
          const subject = `whatsapp:${from}`;
          let conversation = await prisma.conversation.findFirst({ where: { tenantId: match.tenantId, subject, status: { not: "closed" } }, orderBy: { createdAt: "desc" } });
          if (!conversation) {
            conversation = await createConversation(match.tenantId, { channel: "whatsapp", subject, leadId: lead.id, aiHandled: true });
          }
          const stored = await addMessage(match.tenantId, conversation.id, {
            direction: "incoming",
            senderType: "customer",
            content: text,
          });

          const config = await getAiConfig(match.tenantId);
          if (config.enabled && conversation.aiHandled) {
            const answer = await answerQuestion(match.tenantId, text);
            await prisma.message.create({
              data: { conversationId: conversation.id, direction: "outgoing", senderType: "ai", content: answer.answer, deliveryStatus: "not_sent", error: "AI draft only: WhatsApp send requires the Cloud API integration to be tested." },
            });
            void stored;
          }
        }
      }
    }
    return json({ received: true });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
