import { prisma } from "@/lib/db";
import { ApiError, errorResponse, getClientIp, json, readJson } from "@/lib/http";
import { email as emailField, optionalStr, str } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { findIntegrationByCredential } from "@/lib/integrations";
import { createLead } from "@/lib/crm/leads";
import { addMessage, createConversation } from "@/lib/crm/conversations";
import { answerQuestion, getAiConfig } from "@/lib/ai";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Api-Key",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

/**
 * Website chat widget endpoint. Each browser session maps to one conversation.
 * The AI may answer only from approved knowledge; otherwise the conversation is
 * queued for a human.
 */
export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    rateLimit(`public-chat:${ip}`, 40, 60_000);
    const apiKey = request.headers.get("x-api-key") ?? "";
    if (!apiKey) throw new ApiError("Missing X-Api-Key header", 401);
    const match = await findIntegrationByCredential(["website"], "apiKey", apiKey);
    if (!match) throw new ApiError("Invalid API key", 401);

    const body = await readJson<Record<string, unknown>>(request);
    const sessionId = str(body.sessionId, "sessionId", { min: 6, max: 120 });
    const content = str(body.message, "Message", { min: 1, max: 4000 });

    const tenantId = match.tenantId;
    const subject = `widget:${sessionId}`;
    let conversation = await prisma.conversation.findFirst({ where: { tenantId, subject, status: { not: "closed" } }, orderBy: { createdAt: "desc" } });

    if (!conversation) {
      const leadEmail = body.email ? emailField(body.email) : `${sessionId}@widget.local`;
      const lead = await createLead(tenantId, {
        fullName: optionalStr(body.name, 120) ?? "Website visitor",
        email: leadEmail,
        phone: optionalStr(body.phone, 40),
        leadSource: "website_chat",
        leadStatus: "new",
        notes: content,
        sourceUrl: optionalStr(body.url, 500),
        metadata: { widgetSessionId: sessionId, ip },
      });
      conversation = await createConversation(tenantId, {
        channel: "website",
        subject,
        leadId: lead.lead.id,
        aiHandled: true,
      });
    }

    const result = await addMessage(tenantId, conversation.id, {
      direction: "incoming",
      senderType: "customer",
      content,
    });

    let reply: string | null = null;
    let handover = false;
    const config = await getAiConfig(tenantId);
    if (config.enabled && conversation.aiHandled) {
      const answer = await answerQuestion(tenantId, content);
      reply = answer.answer;
      handover = answer.handover;
      await prisma.message.create({
        data: { conversationId: conversation.id, direction: "outgoing", senderType: "ai", content: answer.answer, deliveryStatus: "sent" },
      });
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { lastMessageAt: new Date(), ...(handover ? { status: "pending", aiHandled: false } : {}) },
      });
    }

    return json(
      { ok: true, conversationId: conversation.id, message: result.message, reply, handover, aiEnabled: config.enabled },
      { status: 201, headers: CORS_HEADERS },
    );
  } catch (err) {
    const res = errorResponse(err);
    for (const [k, v] of Object.entries(CORS_HEADERS)) res.headers.set(k, v);
    return res;
  }
}

export const dynamic = "force-dynamic";
