import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, parsePagination, readJson, getClientIp } from "@/lib/http";
import { dateOrNull, num, optionalStr, str } from "@/lib/validation";
import { createDeal, serializeDeal } from "@/lib/crm/deals";
import { audit } from "@/lib/audit";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "deals", "read");
    const url = new URL(request.url);
    const { skip, take, page, pageSize } = parsePagination(url);
    const q = url.searchParams.get("q")?.trim();
    const stageId = url.searchParams.get("stageId");
    const pipelineId = url.searchParams.get("pipelineId");
    const ownerId = url.searchParams.get("ownerId");
    const status = url.searchParams.get("status");
    const where: Prisma.DealWhereInput = {
      tenantId: user.tenantId,
      archivedAt: null,
      ...(stageId ? { stageId } : {}),
      ...(pipelineId ? { pipelineId } : {}),
      ...(ownerId ? { ownerId } : {}),
      ...(status === "open" ? { stage: { isClosedWon: false, isClosedLost: false } } : {}),
      ...(status === "won" ? { stage: { isClosedWon: true } } : {}),
      ...(status === "lost" ? { stage: { isClosedLost: true } } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { company: { name: { contains: q, mode: "insensitive" } } },
              { lead: { fullName: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    };
    const [deals, total] = await Promise.all([
      prisma.deal.findMany({
        where,
        skip,
        take,
        orderBy: [{ updatedAt: "desc" }],
        include: {
          stage: true,
          pipeline: { include: { stages: { orderBy: { order: "asc" } } } },
          company: { select: { id: true, name: true } },
          lead: { select: { id: true, fullName: true, email: true } },
          contact: { select: { id: true, firstName: true, lastName: true } },
          owner: { select: { id: true, firstName: true, lastName: true } },
          _count: { select: { activities: true, tasks: true } },
        },
      }),
      prisma.deal.count({ where }),
    ]);
    return json({ deals: deals.map((d) => ({ ...serializeDeal(d), companyLabel: d.company?.name ?? null })), total, page, pageSize });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "deals", "write");
    const body = await readJson<Record<string, unknown>>(request);
    const deal = await createDeal(
      user.tenantId,
      {
        name: str(body.name, "Deal name", { min: 1, max: 160 }),
        value: body.value === undefined ? 0 : num(body.value, "value", { min: 0 }),
        currency: body.currency ? String(body.currency).toUpperCase().slice(0, 3) : "USD",
        probability: body.probability !== undefined ? num(body.probability, "probability", { min: 0, max: 100 }) : undefined,
        pipelineId: body.pipelineId ? String(body.pipelineId) : null,
        stageId: body.stageId ? String(body.stageId) : null,
        stageKey: body.stageKey ? String(body.stageKey) : undefined,
        companyId: body.companyId ? String(body.companyId) : null,
        leadId: body.leadId ? String(body.leadId) : null,
        contactId: body.contactId ? String(body.contactId) : null,
        ownerId: body.ownerId ? String(body.ownerId) : user.id,
        closeDate: dateOrNull(body.closeDate, "closeDate"),
        notes: optionalStr(body.notes, 5000),
      },
      user.id,
    );
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "deal.created", entityType: "deal", entityId: deal.id, ip: getClientIp(request) });
    return json({ deal: serializeDeal(deal) }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
