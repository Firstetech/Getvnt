import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/http";
import { answerQuestion, summarizeConversation, detectIntent, getAiConfig } from "@/lib/ai";
import { cancelPendingFollowUps, emitEvent } from "@/lib/automation/engine";
import { dispatchAutomation } from "@/lib/automation/dispatch";
import { sendOnChannel } from "@/lib/integrations";
import { requireFeature } from "@/lib/entitlements";

export type ChannelKey = "website" | "email" | "whatsapp" | "instagram" | "facebook" | "sms" | "phone";

export async function listConversations(tenantId: string) {
  const rows = await prisma.conversation.findMany({
    where: { tenantId },
    orderBy: [{ lastMessageAt: "desc" }, { createdAt: "desc" }],
    take: 100,
    include: {
      lead: { select: { id: true, fullName: true, email: true, phone: true, leadScore: true } },
      contact: { select: { id: true, firstName: true, lastName: true, email: true } },
      assignedTo: { select: { id: true, firstName: true, lastName: true } },
      messages: { orderBy: { sentAt: "desc" }, take: 1 },
      _count: { select: { messages: true } },
    },
  });
  return rows.map((c) => ({
    ...c,
    lastMessage: c.messages[0] ?? null,
    messageCount: c._count.messages,
    messages: undefined,
    _count: undefined,
  }));
}

export async function getConversation(tenantId: string, id: string) {
  const conversation = await prisma.conversation.findFirst({
    where: { id, tenantId },
    include: {
      lead: true,
      contact: true,
      assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
      messages: { orderBy: { sentAt: "asc" } },
    },
  });
  if (!conversation) throw new ApiError("Conversation not found", 404);
  return conversation;
}

export async function createConversation(
  tenantId: string,
  input: { channel: ChannelKey; subject?: string | null; leadId?: string | null; contactId?: string | null; assignedToId?: string | null; aiHandled?: boolean },
) {
  if (input.leadId) {
    const lead = await prisma.lead.findFirst({ where: { id: input.leadId, tenantId } });
    if (!lead) throw new ApiError("Lead not found in this workspace", 404);
  }
  if (input.contactId) {
    const contact = await prisma.contact.findFirst({ where: { id: input.contactId, tenantId } });
    if (!contact) throw new ApiError("Contact not found in this workspace", 404);
  }
  return prisma.conversation.create({
    data: {
      tenantId,
      channel: input.channel,
      subject: input.subject ?? null,
      leadId: input.leadId ?? null,
      contactId: input.contactId ?? null,
      assignedToId: input.assignedToId ?? null,
      aiHandled: input.aiHandled ?? false,
      status: "open",
    },
  });
}

export async function addMessage(
  tenantId: string,
  conversationId: string,
  input: { direction: "incoming" | "outgoing"; senderType?: "customer" | "agent" | "ai" | "system"; senderId?: string | null; content: string; sendExternal?: boolean },
) {
  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, tenantId },
    include: { lead: true, contact: true },
  });
  if (!conversation) throw new ApiError("Conversation not found", 404);

  const senderType = input.senderType ?? (input.direction === "incoming" ? "customer" : "agent");
  const message = await prisma.message.create({
    data: {
      conversationId,
      direction: input.direction,
      senderType,
      senderId: input.senderId ?? null,
      content: input.content,
      deliveryStatus: input.direction === "incoming" ? "delivered" : "pending",
      readAt: input.direction === "incoming" ? new Date() : null,
    },
  });
  await prisma.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: new Date() } });

  if (input.direction === "incoming") {
    if (conversation.leadId) {
      await prisma.lead.updateMany({ where: { id: conversation.leadId, tenantId }, data: { lastActivityAt: new Date() } });
      await cancelPendingFollowUps(tenantId, conversation.leadId, "Customer responded");
    }
    const { intent } = detectIntent(input.content);
    await dispatchAutomation({
      tenantId,
      event: "conversation.message_received",
      entityType: "conversation",
      entityId: conversationId,
      dedupeKey: `msg-${message.id}`,
      payload: { conversation: { id: conversationId, channel: conversation.channel }, lead: conversation.lead, message: { ...message, content: message.content }, intent },
    });
    if (intent === "opt_out") {
      const address = conversation.lead?.email ?? conversation.lead?.phone ?? conversation.contact?.email;
      if (address) await prisma.optOut.upsert({ where: { tenantId_channel_address: { tenantId, channel: conversation.channel, address } }, create: { tenantId, channel: conversation.channel, address, reason: "Customer opted out in conversation" }, update: {} });
    }
    // AI auto-reply
    const config = await getAiConfig(tenantId);
    if (config.enabled && conversation.aiHandled && input.senderType !== "agent") {
      const reply = await answerQuestion(tenantId, input.content, []);
      if (reply.handover) {
        await prisma.conversation.update({ where: { id: conversationId }, data: { status: "pending", aiHandled: false } });
        await dispatchAutomation({
          tenantId,
          event: "conversation.handover",
          entityType: "conversation",
          entityId: conversationId,
          dedupeKey: `handover-${conversationId}-${Math.floor(Date.now() / 60000)}`,
          payload: { conversation: { id: conversationId, channel: conversation.channel }, lead: conversation.lead },
        });
      } else {
        const aiMessage = await prisma.message.create({
          data: { conversationId, direction: "outgoing", senderType: "ai", content: reply.answer, deliveryStatus: "sent" },
        });
        await prisma.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: new Date() } });
        return { message, aiReply: aiMessage, intent, aiProvider: reply.provider };
      }
    }
    return { message, aiReply: null, intent };
  }

  if (input.sendExternal) {
    const recipient = conversation.channel === "email" ? conversation.lead?.email ?? conversation.contact?.email : conversation.lead?.phone ?? conversation.contact?.phone;
    if (!recipient) {
      await prisma.message.update({ where: { id: message.id }, data: { deliveryStatus: "failed", error: "No recipient address on record" } });
      return { message: { ...message, deliveryStatus: "failed" }, aiReply: null };
    }
    await requireFeature(tenantId, "conversations");
    const result = await sendOnChannel(tenantId, conversation.channel, recipient, conversation.subject, input.content);
    const updated = await prisma.message.update({
      where: { id: message.id },
      data: {
        deliveryStatus: result.status === "sent" ? "sent" : result.status === "queued" ? "pending" : "not_sent",
        error: result.status === "sent" ? null : result.reason ?? "Provider did not confirm delivery",
        externalId: result.providerId ?? null,
      },
    });
    return { message: updated, aiReply: null };
  }

  return { message, aiReply: null };
}

export async function handoverConversation(tenantId: string, id: string, userId?: string | null) {
  const conversation = await prisma.conversation.findFirst({ where: { id, tenantId } });
  if (!conversation) throw new ApiError("Conversation not found", 404);
  let assignee = userId ?? null;
  if (!assignee) {
    const fallback = await prisma.user.findFirst({ where: { tenantId, status: "active", role: { in: ["manager", "support_rep", "admin"] } }, select: { id: true } });
    assignee = fallback?.id ?? null;
  }
  const updated = await prisma.conversation.update({
    where: { id },
    data: { aiHandled: false, status: "pending", assignedToId: assignee },
  });
  await emitEvent({
    tenantId,
    event: "conversation.handover",
    entityType: "conversation",
    entityId: id,
    dedupeKey: `manual-handover-${id}-${Math.floor(Date.now() / 60000)}`,
    payload: { conversation: { id, channel: conversation.channel }, lead: conversation.leadId ? { id: conversation.leadId } : null },
  });
  return updated;
}

export async function closeConversation(tenantId: string, id: string) {
  const result = await prisma.conversation.updateMany({ where: { id, tenantId }, data: { status: "closed", closedAt: new Date() } });
  if (!result.count) throw new ApiError("Conversation not found", 404);
}

export async function summarize(tenantId: string, id: string) {
  const conversation = await getConversation(tenantId, id);
  const { summary, provider } = await summarizeConversation(
    tenantId,
    conversation.messages.map((m) => ({ senderType: m.senderType, content: m.content })),
  );
  await prisma.conversation.update({ where: { id }, data: { aiSummary: summary } });
  return { summary, provider };
}

export async function findOrCreateForLead(tenantId: string, leadId: string, channel: ChannelKey) {
  const existing = await prisma.conversation.findFirst({ where: { tenantId, leadId, channel, status: { not: "closed" } }, orderBy: { createdAt: "desc" } });
  if (existing) return existing;
  return prisma.conversation.create({ data: { tenantId, leadId, channel, status: "open", aiHandled: true, subject: `${channel} conversation` } });
}

export const _prismaJson = Prisma.JsonNull;
