import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { assertOwnership, requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson, getClientIp } from "@/lib/http";
import { optionalStr, stringArray } from "@/lib/validation";
import { audit } from "@/lib/audit";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "companies", "read");
    const { id } = await params;
    const company = await prisma.company.findFirst({
      where: { id, tenantId: user.tenantId },
      include: {
        owner: { select: { id: true, firstName: true, lastName: true } },
        contacts: { where: { archivedAt: null } },
        deals: { include: { stage: true, owner: { select: { id: true, firstName: true, lastName: true } } } },
        activities: { orderBy: { createdAt: "desc" }, take: 50 },
      },
    });
    if (!company) return json({ error: "Company not found" }, { status: 404 });
    const leads = await prisma.lead.findMany({ where: { tenantId: user.tenantId, company: { equals: company.name, mode: "insensitive" }, archivedAt: null } });
    return json({ company, leads });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "companies", "write");
    const { id } = await params;
    const existing = await prisma.company.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!existing) return json({ error: "Company not found" }, { status: 404 });
    assertOwnership(user, existing.ownerId);
    const body = await readJson<Record<string, unknown>>(request);
    const company = await prisma.company.update({
      where: { id },
      data: {
        ...(body.name !== undefined ? { name: optionalStr(body.name, 160) ?? existing.name } : {}),
        ...(body.domain !== undefined ? { domain: optionalStr(body.domain, 160) } : {}),
        ...(body.industry !== undefined ? { industry: optionalStr(body.industry, 120) } : {}),
        ...(body.size !== undefined ? { size: optionalStr(body.size, 60) } : {}),
        ...(body.location !== undefined ? { location: optionalStr(body.location, 160) } : {}),
        ...(body.phone !== undefined ? { phone: optionalStr(body.phone, 40) } : {}),
        ...(body.website !== undefined ? { website: optionalStr(body.website, 300) } : {}),
        ...(body.ownerId !== undefined ? { ownerId: body.ownerId ? String(body.ownerId) : null } : {}),
        ...(body.notes !== undefined ? { notes: optionalStr(body.notes, 5000) } : {}),
        ...(body.tags !== undefined ? { tags: stringArray(body.tags) } : {}),
        ...(body.archived === true ? { archivedAt: new Date() } : {}),
      },
    });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "company.updated", entityType: "company", entityId: id, ip: getClientIp(request) });
    return json({ company });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "companies", "delete");
    const { id } = await params;
    const existing = await prisma.company.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!existing) return json({ error: "Company not found" }, { status: 404 });
    assertOwnership(user, existing.ownerId);
    await prisma.company.update({ where: { id }, data: { archivedAt: new Date() } });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "company.archived", entityType: "company", entityId: id, ip: getClientIp(request) });
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
