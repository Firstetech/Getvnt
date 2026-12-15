import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { assertOwnership, requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson, getClientIp } from "@/lib/http";
import { dateOrNull, num, optionalStr } from "@/lib/validation";
import { changeDealStage, serializeDeal, updateDeal } from "@/lib/crm/deals";
import { audit } from "@/lib/audit";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "deals", "read");
    const { id } = await params;
    const deal = await prisma.deal.findFirst({
      where: { id, tenantId: user.tenantId },
      include: {
        stage: true,
        pipeline: { include: { stages: { orderBy: { order: "asc" } } } },
        company: true,
        lead: true,
        contact: true,
        owner: { select: { id: true, firstName: true, lastName: true, email: true } },
        activities: { orderBy: { createdAt: "desc" }, take: 50 },
        tasks: { orderBy: { dueDate: "asc" } },
        stageHistory: { orderBy: { createdAt: "desc" }, include: { fromStage: true, toStage: true } },
      },
    });
    if (!deal) return json({ error: "Deal not found" }, { status: 404 });
    return json({ deal: serializeDeal(deal) });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "deals", "write");
    const { id } = await params;
    const existing = await prisma.deal.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!existing) return json({ error: "Deal not found" }, { status: 404 });
    assertOwnership(user, existing.ownerId);

    const body = await readJson<Record<string, unknown>>(request);
    if (body.stageId || body.stageKey) {
      const deal = await changeDealStage(user.tenantId, id, { stageId: body.stageId ? String(body.stageId) : undefined, stageKey: body.stageKey ? String(body.stageKey) : undefined }, user.id, optionalStr(body.stageNote, 500) ?? undefined);
      await audit({ tenantId: user.tenantId, actorId: user.id, action: "deal.stage_changed", entityType: "deal", entityId: id, ip: getClientIp(request) });
      return json({ deal: serializeDeal(deal) });
    }
    const deal = await updateDeal(user.tenantId, id, {
      ...(body.name !== undefined ? { name: String(body.name) } : {}),
      ...(body.value !== undefined ? { value: num(body.value, "value", { min: 0 }) } : {}),
      ...(body.currency !== undefined ? { currency: String(body.currency).toUpperCase().slice(0, 3) } : {}),
      ...(body.probability !== undefined ? { probability: num(body.probability, "probability", { min: 0, max: 100 }) } : {}),
      ...(body.companyId !== undefined ? { companyId: body.companyId ? String(body.companyId) : null } : {}),
      ...(body.leadId !== undefined ? { leadId: body.leadId ? String(body.leadId) : null } : {}),
      ...(body.contactId !== undefined ? { contactId: body.contactId ? String(body.contactId) : null } : {}),
      ...(body.ownerId !== undefined ? { ownerId: body.ownerId ? String(body.ownerId) : null } : {}),
      ...(body.closeDate !== undefined ? { closeDate: dateOrNull(body.closeDate, "closeDate") } : {}),
      ...(body.notes !== undefined ? { notes: optionalStr(body.notes, 5000) } : {}),
      ...(body.wonReason !== undefined ? { wonReason: optionalStr(body.wonReason, 500) } : {}),
      ...(body.lostReason !== undefined ? { lostReason: optionalStr(body.lostReason, 500) } : {}),
      ...(body.archived !== undefined ? { archived: Boolean(body.archived) } : {}),
    });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "deal.updated", entityType: "deal", entityId: id, ip: getClientIp(request) });
    return json({ deal: serializeDeal(deal as unknown as Record<string, unknown>) });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "deals", "delete");
    const { id } = await params;
    const existing = await prisma.deal.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!existing) return json({ error: "Deal not found" }, { status: 404 });
    assertOwnership(user, existing.ownerId);
    await prisma.deal.update({ where: { id }, data: { archivedAt: new Date() } });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "deal.archived", entityType: "deal", entityId: id, ip: getClientIp(request) });
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
