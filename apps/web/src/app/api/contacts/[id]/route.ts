import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { assertOwnership, requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson, getClientIp } from "@/lib/http";
import { jsonObject, optionalStr, stringArray } from "@/lib/validation";
import { audit } from "@/lib/audit";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "contacts", "read");
    const { id } = await params;
    const contact = await prisma.contact.findFirst({
      where: { id, tenantId: user.tenantId },
      include: {
        company: true,
        lead: true,
        deals: { include: { stage: true } },
        activities: { orderBy: { createdAt: "desc" }, take: 50 },
        tasks: true,
        conversations: { include: { messages: { orderBy: { sentAt: "desc" }, take: 1 } } },
      },
    });
    if (!contact) return json({ error: "Contact not found" }, { status: 404 });
    return json({ contact });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "contacts", "write");
    const { id } = await params;
    const existing = await prisma.contact.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!existing) return json({ error: "Contact not found" }, { status: 404 });
    assertOwnership(user, existing.ownerId);
    const body = await readJson<Record<string, unknown>>(request);

    const contact = await prisma.contact.update({
      where: { id },
      data: {
        ...(body.firstName !== undefined ? { firstName: optionalStr(body.firstName, 80) ?? existing.firstName } : {}),
        ...(body.lastName !== undefined ? { lastName: optionalStr(body.lastName, 80) ?? "" } : {}),
        ...(body.email !== undefined ? { email: optionalStr(body.email, 254)?.toLowerCase() ?? null } : {}),
        ...(body.phone !== undefined ? { phone: optionalStr(body.phone, 40) } : {}),
        ...(body.companyId !== undefined ? { companyId: body.companyId ? String(body.companyId) : null } : {}),
        ...(body.company !== undefined ? { companyName: optionalStr(body.company, 160) } : {}),
        ...(body.jobTitle !== undefined ? { jobTitle: optionalStr(body.jobTitle, 120) } : {}),
        ...(body.address !== undefined ? { address: optionalStr(body.address, 300) } : {}),
        ...(body.status !== undefined ? { status: String(body.status) as "lead" } : {}),
        ...(body.ownerId !== undefined ? { ownerId: body.ownerId ? String(body.ownerId) : null } : {}),
        ...(body.tags !== undefined ? { tags: stringArray(body.tags) } : {}),
        ...(body.customFields !== undefined ? { customFields: jsonObject(body.customFields) ?? undefined } : {}),
        ...(body.notes !== undefined ? { notes: optionalStr(body.notes, 5000) } : {}),
        ...(body.archived === true ? { archivedAt: new Date() } : {}),
      } as Prisma.ContactUncheckedUpdateInput,
    });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "contact.updated", entityType: "contact", entityId: id, ip: getClientIp(request) });
    return json({ contact });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "contacts", "delete");
    const { id } = await params;
    const existing = await prisma.contact.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!existing) return json({ error: "Contact not found" }, { status: 404 });
    assertOwnership(user, existing.ownerId);
    await prisma.contact.update({ where: { id }, data: { archivedAt: new Date() } });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "contact.archived", entityType: "contact", entityId: id, ip: getClientIp(request) });
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
