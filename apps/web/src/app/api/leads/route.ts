import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, parsePagination, readJson, getClientIp } from "@/lib/http";
import { bool, jsonObject, num, optionalStr, str, stringArray } from "@/lib/validation";
import { createLead, serializeLead } from "@/lib/crm/leads";
import { audit } from "@/lib/audit";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "leads", "read");
    const url = new URL(request.url);
    const { skip, take, page, pageSize } = parsePagination(url);
    const q = url.searchParams.get("q")?.trim();
    const status = url.searchParams.get("status");
    const source = url.searchParams.get("source");
    const category = url.searchParams.get("category");
    const ownerId = url.searchParams.get("ownerId");
    const tag = url.searchParams.get("tag");
    const archived = url.searchParams.get("archived") === "true";

    const where: Prisma.LeadWhereInput = {
      tenantId: user.tenantId,
      archivedAt: archived ? { not: null } : null,
      ...(status ? { leadStatus: status } : {}),
      ...(source ? { leadSource: source as Prisma.LeadWhereInput["leadSource"] } : {}),
      ...(category ? { qualificationCategory: category as Prisma.LeadWhereInput["qualificationCategory"] } : {}),
      ...(ownerId ? { ownerId } : {}),
      ...(tag ? { tags: { has: tag } } : {}),
      ...(q
        ? {
            OR: [
              { fullName: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { company: { contains: q, mode: "insensitive" } },
              { phone: { contains: q } },
            ],
          }
        : {}),
    };

    const [leads, total] = await Promise.all([
      prisma.lead.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take,
        include: { owner: { select: { id: true, firstName: true, lastName: true, email: true } } },
      }),
      prisma.lead.count({ where }),
    ]);

    return json({ leads: leads.map(serializeLead), total, page, pageSize });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "leads", "write");
    const body = await readJson<Record<string, unknown>>(request);

    const fullName = str(body.fullName ?? body.name, "Full name", { min: 1, max: 120 });
    const leadEmail = str(body.email, "Email", { min: 3, max: 254 }).toLowerCase();
    const ownerId = body.ownerId ? String(body.ownerId) : null;
    if (ownerId) {
      const owner = await prisma.user.findFirst({ where: { id: ownerId, tenantId: user.tenantId } });
      if (!owner) throw Object.assign(new Error("Owner not found in this workspace"), { status: 404 });
    }

    const result = await createLead(
      user.tenantId,
      {
        fullName,
        email: leadEmail,
        phone: optionalStr(body.phone, 40),
        company: optionalStr(body.company, 160),
        companyId: body.companyId ? String(body.companyId) : null,
        jobTitle: optionalStr(body.jobTitle, 120),
        leadSource: String(body.leadSource ?? body.source ?? "manual"),
        leadStatus: body.leadStatus ? String(body.leadStatus) : "new",
        ownerId: ownerId ?? user.id,
        tags: stringArray(body.tags),
        customFields: jsonObject(body.customFields),
        notes: optionalStr(body.notes, 5000),
        sourceUrl: optionalStr(body.sourceUrl, 500),
        value: body.value === undefined ? 0 : num(body.value, "value", { min: 0 }),
        currency: body.currency ? String(body.currency).toUpperCase().slice(0, 3) : "USD",
        metadata: jsonObject(body.metadata),
      },
      { rejectDuplicates: bool(body.rejectDuplicates, false), actorId: user.id },
    );

    await audit({
      tenantId: user.tenantId,
      actorId: user.id,
      action: "lead.created",
      entityType: "lead",
      entityId: result.lead.id,
      ip: getClientIp(request),
      metadata: { duplicateOf: result.duplicate?.id ?? null, score: result.lead.leadScore },
    });

    return json({ lead: serializeLead(result.lead), duplicate: result.duplicate, qualification: result.qualification }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
