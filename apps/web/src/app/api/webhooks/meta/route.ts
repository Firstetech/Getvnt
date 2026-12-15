import { prisma } from "@/lib/db";
import { ApiError, errorResponse, json } from "@/lib/http";
import { findIntegrationByCredential } from "@/lib/integrations";
import { addMessage, createConversation } from "@/lib/crm/conversations";
import { createLead } from "@/lib/crm/leads";
import { verifyMetaSignature } from "@/lib/webhooks";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge") ?? "";
  const expected = process.env.META_VERIFY_TOKEN;
  if (mode === "subscribe" && expected && token === expected) {
    return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return json({ error: "Verification failed" }, { status: 403 });
}

/**
 * Instagram / Facebook Messenger webhook. Signatures are verified with the app
 * secret saved on the matching integration before any data is processed.
 */
export async function POST(request: Request) {
  try {
    const raw = await request.text();
    const body = JSON.parse(raw) as {
      object?: string;
      entry?: { id?: string; messaging?: { sender?: { id?: string }; message?: { mid?: string; text?: string } }[] }[];
    };

    for (const entry of body.entry ?? []) {
      const pageId = entry.id;
      if (!pageId) continue;
      const isInstagram = body.object === "instagram";
      const provider = isInstagram ? "meta_instagram" : "meta_facebook";
      const match = await findIntegrationByCredential([provider], "pageId", pageId);
      if (!match) continue;
      const appSecret = String(match.config.appSecret ?? "");
      if (!appSecret) throw new ApiError(`${provider} app secret is not configured; refusing unsigned webhook`, 503);
      if (!verifyMetaSignature(raw, request.headers.get("x-hub-signature-256"), appSecret)) {
        throw new ApiError("Invalid Meta signature", 401);
      }

      for (const event of entry.messaging ?? []) {
        const sender = event.sender?.id;
        const text = event.message?.text?.trim();
        if (!sender || !text) continue;

        let lead = await prisma.lead.findFirst({ where: { tenantId: match.tenantId, metadata: { path: ["metaSenderId"], equals: sender } } });
        if (!lead) {
          const created = await createLead(match.tenantId, {
            fullName: `${isInstagram ? "Instagram" : "Facebook"} user ${sender.slice(-4)}`,
            email: `${sender}@${isInstagram ? "instagram" : "facebook"}.local`,
            leadSource: isInstagram ? "instagram" : "facebook",
            leadStatus: "new",
            notes: text,
            metadata: { metaSenderId: sender, pageId },
          });
          lead = created.lead;
        }
        const subject = `${provider}:${sender}`;
        let conversation = await prisma.conversation.findFirst({ where: { tenantId: match.tenantId, subject, status: { not: "closed" } }, orderBy: { createdAt: "desc" } });
        if (!conversation) {
          conversation = await createConversation(match.tenantId, {
            channel: isInstagram ? "instagram" : "facebook",
            subject,
            leadId: lead.id,
            aiHandled: true,
          });
        }
        await addMessage(match.tenantId, conversation.id, { direction: "incoming", senderType: "customer", content: text });
      }
    }
    return json({ received: true });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
