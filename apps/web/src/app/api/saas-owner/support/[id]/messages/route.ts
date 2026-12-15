import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { str } from "@/lib/validation";
import { audit } from "@/lib/audit";

export const POST = withOwner<{ params: Promise<{ id: string }> }>("support:write", async ({ owner, request, ctx }) => {
  const { id } = await ctx.params;
  const ticket = await prisma.supportTicket.findUnique({ where: { id } });
  if (!ticket) throw new ApiError("Ticket not found", 404);
  const body = await readJson<Record<string, unknown>>(request);
  const message = await prisma.supportTicketMessage.create({
    data: {
      ticketId: id,
      authorType: "owner",
      authorId: owner.id,
      body: str(body.body, "Message", { min: 1, max: 8000 }),
      isInternal: Boolean(body.isInternal),
    },
  });
  // A reply moves an open ticket into pending; internal notes do not.
  if (!message.isInternal && ticket.status === "open") {
    await prisma.supportTicket.update({ where: { id }, data: { status: "pending" } });
  }
  await audit({
    actorType: "owner",
    actorId: owner.id,
    action: message.isInternal ? "support_ticket.note_added" : "support_ticket.replied",
    entityType: "support_ticket",
    entityId: id,
    tenantId: ticket.tenantId,
    metadata: { internal: message.isInternal },
  });
  return json({ message }, { status: 201 });
});

export const dynamic = "force-dynamic";
