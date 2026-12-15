import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, parsePagination, readJson, getClientIp } from "@/lib/http";
import { dateOrNull, oneOf, optionalStr, str } from "@/lib/validation";
import { audit } from "@/lib/audit";

const TYPES = ["call", "email", "meeting", "note", "task", "sms", "whatsapp"] as const;
const DIRECTIONS = ["inbound", "outbound", "internal"] as const;

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "activities", "read");
    const url = new URL(request.url);
    const { skip, take, page, pageSize } = parsePagination(url);
    const leadId = url.searchParams.get("leadId");
    const contactId = url.searchParams.get("contactId");
    const dealId = url.searchParams.get("dealId");
    const companyId = url.searchParams.get("companyId");
    const type = url.searchParams.get("type");
    const where: Prisma.ActivityWhereInput = {
      tenantId: user.tenantId,
      ...(leadId ? { relatedLeadId: leadId } : {}),
      ...(contactId ? { relatedContactId: contactId } : {}),
      ...(dealId ? { relatedDealId: dealId } : {}),
      ...(companyId ? { relatedCompanyId: companyId } : {}),
      ...(type ? { type: type as Prisma.ActivityWhereInput["type"] } : {}),
    };
    const [activities, total] = await Promise.all([
      prisma.activity.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: { owner: { select: { id: true, firstName: true, lastName: true } } },
      }),
      prisma.activity.count({ where }),
    ]);
    return json({ activities, total, page, pageSize });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "activities", "write");
    const body = await readJson<Record<string, unknown>>(request);

    // Every referenced record must belong to the caller's tenant.
    const refs: [string, string | undefined][] = [
      ["lead", body.relatedLeadId ? String(body.relatedLeadId) : undefined],
      ["contact", body.relatedContactId ? String(body.relatedContactId) : undefined],
      ["deal", body.relatedDealId ? String(body.relatedDealId) : undefined],
      ["company", body.relatedCompanyId ? String(body.relatedCompanyId) : undefined],
    ];
    for (const [kind, id] of refs) {
      if (!id) continue;
      const exists =
        kind === "lead"
          ? await prisma.lead.findFirst({ where: { id, tenantId: user.tenantId }, select: { id: true } })
          : kind === "contact"
            ? await prisma.contact.findFirst({ where: { id, tenantId: user.tenantId }, select: { id: true } })
            : kind === "deal"
              ? await prisma.deal.findFirst({ where: { id, tenantId: user.tenantId }, select: { id: true } })
              : await prisma.company.findFirst({ where: { id, tenantId: user.tenantId }, select: { id: true } });
      if (!exists) return json({ error: `Related ${kind} not found in this workspace` }, { status: 404 });
    }

    const activity = await prisma.activity.create({
      data: {
        tenantId: user.tenantId,
        type: oneOf(body.type, TYPES, "type", "note"),
        subject: str(body.subject, "Subject", { min: 1, max: 200 }),
        description: optionalStr(body.description, 5000),
        direction: oneOf(body.direction, DIRECTIONS, "direction", "internal"),
        relatedLeadId: body.relatedLeadId ? String(body.relatedLeadId) : null,
        relatedContactId: body.relatedContactId ? String(body.relatedContactId) : null,
        relatedDealId: body.relatedDealId ? String(body.relatedDealId) : null,
        relatedCompanyId: body.relatedCompanyId ? String(body.relatedCompanyId) : null,
        ownerId: user.id,
        scheduledAt: dateOrNull(body.scheduledAt, "scheduledAt"),
        completedAt: dateOrNull(body.completedAt, "completedAt"),
        duration: body.duration !== undefined ? Number(body.duration) : null,
        outcome: optionalStr(body.outcome, 500),
      },
    });
    if (body.relatedLeadId) {
      await prisma.lead.updateMany({ where: { id: String(body.relatedLeadId), tenantId: user.tenantId }, data: { lastActivityAt: new Date() } });
    }
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "activity.created", entityType: "activity", entityId: activity.id, ip: getClientIp(request) });
    return json({ activity }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
