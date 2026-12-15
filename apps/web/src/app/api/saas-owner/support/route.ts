import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { email as emailField, oneOf, optionalStr, str } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { dispatchPlatformEvent } from "@/lib/platform-webhooks";

const STATUSES = ["open", "pending", "resolved", "closed"] as const;
const PRIORITIES = ["low", "normal", "high", "urgent"] as const;

export const GET = withOwner("support:read", async ({ request }) => {
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const q = url.searchParams.get("q")?.trim();
  const tickets = await prisma.supportTicket.findMany({
    where: {
      ...(status ? { status: status as "open" } : {}),
      ...(q
        ? {
            OR: [
              { subject: { contains: q, mode: "insensitive" } },
              { requesterEmail: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 200,
    include: {
      tenant: { select: { id: true, name: true, slug: true } },
      _count: { select: { messages: true } },
    },
  });
  const [open, pending, resolved, closed] = await Promise.all([
    prisma.supportTicket.count({ where: { status: "open" } }),
    prisma.supportTicket.count({ where: { status: "pending" } }),
    prisma.supportTicket.count({ where: { status: "resolved" } }),
    prisma.supportTicket.count({ where: { status: "closed" } }),
  ]);
  return json({ tickets, totals: { open, pending, resolved, closed } });
});

export const POST = withOwner("support:write", async ({ owner, request }) => {
  const body = await readJson<Record<string, unknown>>(request);
  const tenantId = body.tenantId ? String(body.tenantId) : null;
  if (tenantId && !(await prisma.tenant.findUnique({ where: { id: tenantId } }))) {
    throw new ApiError("Tenant not found", 404);
  }
  const created = await prisma.supportTicket.create({
    data: {
      tenantId,
      requesterEmail: emailField(body.requesterEmail, "requesterEmail"),
      requesterName: optionalStr(body.requesterName, 120),
      subject: str(body.subject, "Subject", { min: 2, max: 160 }),
      body: str(body.body, "Body", { min: 2, max: 8000 }),
      status: oneOf(body.status, STATUSES, "status", "open"),
      priority: oneOf(body.priority, PRIORITIES, "priority", "normal"),
      assignedToId: optionalStr(body.assignedToId, 40),
    },
  });
  await audit({
    actorType: "owner",
    actorId: owner.id,
    action: "support_ticket.created",
    entityType: "support_ticket",
    entityId: created.id,
    tenantId,
    metadata: { subject: created.subject, priority: created.priority },
  });
  await dispatchPlatformEvent("ticket.created", { id: created.id, subject: created.subject, tenantId });
  return json({ ticket: created }, { status: 201 });
});

export const dynamic = "force-dynamic";
