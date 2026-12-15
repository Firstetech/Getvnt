import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { assertOwnership, requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson, getClientIp } from "@/lib/http";
import { bool, jsonObject, num, optionalStr, str, stringArray } from "@/lib/validation";
import { serializeLead, updateLead } from "@/lib/crm/leads";
import { archiveLead } from "@/lib/crm/leads";
import { audit } from "@/lib/audit";

async function loadLead(tenantId: string, id: string) {
  return prisma.lead.findFirst({
    where: { id, tenantId },
    include: {
      owner: { select: { id: true, firstName: true, lastName: true, email: true } },
      contacts: true,
      deals: { include: { stage: true } },
      activities: { orderBy: { createdAt: "desc" }, take: 50 },
      tasks: { orderBy: { dueDate: "asc" } },
      conversations: { include: { messages: { orderBy: { sentAt: "desc" }, take: 1 } }, orderBy: { updatedAt: "desc" } },
    },
  });
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "leads", "read");
    const { id } = await params;
    const lead = await loadLead(user.tenantId, id);
    if (!lead) return json({ error: "Lead not found" }, { status: 404 });
    return json({ lead: serializeLead(lead) });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "leads", "write");
    const { id } = await params;
    const existing = await prisma.lead.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!existing) return json({ error: "Lead not found" }, { status: 404 });
    assertOwnership(user, existing.ownerId);

    const body = await readJson<Record<string, unknown>>(request);
    const lead = await updateLead(user.tenantId, id, {
      ...(body.fullName !== undefined ? { fullName: str(body.fullName, "Full name", { max: 120 }) } : {}),
      ...(body.email !== undefined ? { email: str(body.email, "Email", { max: 254 }).toLowerCase() } : {}),
      ...(body.phone !== undefined ? { phone: optionalStr(body.phone, 40) } : {}),
      ...(body.company !== undefined ? { company: optionalStr(body.company, 160) } : {}),
      ...(body.companyId !== undefined ? { companyId: body.companyId ? String(body.companyId) : null } : {}),
      ...(body.jobTitle !== undefined ? { jobTitle: optionalStr(body.jobTitle, 120) } : {}),
      ...(body.leadSource !== undefined ? { leadSource: String(body.leadSource) } : {}),
      ...(body.leadStatus !== undefined ? { leadStatus: String(body.leadStatus) } : {}),
      ...(body.ownerId !== undefined ? { ownerId: body.ownerId ? String(body.ownerId) : null } : {}),
      ...(body.tags !== undefined ? { tags: stringArray(body.tags) } : {}),
      ...(body.customFields !== undefined ? { customFields: jsonObject(body.customFields) } : {}),
      ...(body.notes !== undefined ? { notes: optionalStr(body.notes, 5000) } : {}),
      ...(body.sourceUrl !== undefined ? { sourceUrl: optionalStr(body.sourceUrl, 500) } : {}),
      ...(body.value !== undefined ? { value: num(body.value, "value", { min: 0 }) } : {}),
      ...(body.currency !== undefined ? { currency: String(body.currency).toUpperCase().slice(0, 3) } : {}),
      ...(body.metadata !== undefined ? { metadata: jsonObject(body.metadata) } : {}),
      ...(body.archived !== undefined ? { archived: bool(body.archived) } : {}),
    });

    await audit({ tenantId: user.tenantId, actorId: user.id, action: "lead.updated", entityType: "lead", entityId: id, ip: getClientIp(request) });
    return json({ lead: serializeLead(lead) });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "leads", "delete");
    const { id } = await params;
    const existing = await prisma.lead.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!existing) return json({ error: "Lead not found" }, { status: 404 });
    assertOwnership(user, existing.ownerId);
    await archiveLead(user.tenantId, id);
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "lead.archived", entityType: "lead", entityId: id, ip: getClientIp(request) });
    return json({ ok: true, archived: true });
  } catch (err) {
    return errorResponse(err);
  }
}
