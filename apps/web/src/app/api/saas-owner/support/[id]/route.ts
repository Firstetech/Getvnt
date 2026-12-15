import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { oneOf } from "@/lib/validation";
import { audit } from "@/lib/audit";

const STATUSES = ["open", "pending", "resolved", "closed"] as const;
const PRIORITIES = ["low", "normal", "high", "urgent"] as const;

export const GET = withOwner<{ params: Promise<{ id: string }> }>("support:read", async ({ ctx }) => {
  const { id } = await ctx.params;
  const ticket = await prisma.supportTicket.findUnique({
    where: { id },
    include: {
      tenant: { select: { id: true, name: true, slug: true, email: true } },
      messages: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!ticket) throw new ApiError("Ticket not found", 404);
  return json({ ticket });
});

export const PATCH = withOwner<{ params: Promise<{ id: string }> }>("support:write", async ({ owner, request, ctx }) => {
  const { id } = await ctx.params;
  const existing = await prisma.supportTicket.findUnique({ where: { id } });
  if (!existing) throw new ApiError("Ticket not found", 404);
  const body = await readJson<Record<string, unknown>>(request);
  const data: Record<string, unknown> = {};
  if (body.status !== undefined) data.status = oneOf(body.status, STATUSES, "status");
  if (body.priority !== undefined) data.priority = oneOf(body.priority, PRIORITIES, "priority");
  if (body.assignedToId !== undefined) data.assignedToId = body.assignedToId ? String(body.assignedToId) : null;
  if (body.subject !== undefined) data.subject = String(body.subject).slice(0, 160);

  const updated = await prisma.supportTicket.update({ where: { id }, data });
  await audit({
    actorType: "owner",
    actorId: owner.id,
    action: "support_ticket.updated",
    entityType: "support_ticket",
    entityId: id,
    tenantId: existing.tenantId,
    metadata: { status: updated.status, priority: updated.priority },
  });
  return json({ ticket: updated });
});

export const DELETE = withOwner<{ params: Promise<{ id: string }> }>("support:write", async ({ owner, ctx }) => {
  const { id } = await ctx.params;
  const deleted = await prisma.supportTicket.delete({ where: { id } }).catch(() => null);
  if (!deleted) throw new ApiError("Ticket not found", 404);
  await audit({ actorType: "owner", actorId: owner.id, action: "support_ticket.deleted", entityType: "support_ticket", entityId: id });
  return json({ deleted: true });
});

export const dynamic = "force-dynamic";
