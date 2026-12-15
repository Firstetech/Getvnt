import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson } from "@/lib/http";
import { num, optionalStr, str } from "@/lib/validation";
import { ensureDefaultPipeline } from "@/lib/crm/deals";
import { audit } from "@/lib/audit";

export async function GET() {
  try {
    const user = await requireUser();
    requirePermission(user, "pipelines", "read");
    await ensureDefaultPipeline(user.tenantId);
    const pipelines = await prisma.pipeline.findMany({
      where: { tenantId: user.tenantId },
      orderBy: [{ isDefault: "desc" }, { name: "asc" }],
      include: {
        stages: { orderBy: { order: "asc" } },
        deals: {
          where: { archivedAt: null },
          include: { lead: { select: { id: true, fullName: true } }, company: { select: { id: true, name: true } }, owner: { select: { id: true, firstName: true, lastName: true } } },
        },
      },
    });
    return json({
      pipelines: pipelines.map((p) => ({
        ...p,
        deals: p.deals.map((d) => ({
          id: d.id,
          name: d.name,
          value: Number(d.value),
          currency: d.currency,
          stageId: d.stageId,
          company: d.company?.name ?? null,
          contactName: d.lead?.fullName ?? null,
          ownerName: [d.owner?.firstName, d.owner?.lastName].filter(Boolean).join(" ") || null,
          createdAt: d.createdAt,
        })),
        totalValue: p.deals.reduce((sum, d) => sum + Number(d.value), 0),
      })),
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "pipelines", "write");
    const body = await readJson<Record<string, unknown>>(request);
    const name = str(body.name, "Pipeline name", { min: 1, max: 80 });
    const stages = Array.isArray(body.stages) ? (body.stages as Record<string, unknown>[]) : [];
    const pipeline = await prisma.pipeline.create({
      data: {
        tenantId: user.tenantId,
        name,
        isDefault: body.isDefault === true,
        stages: {
          create: stages.map((stage, index) => ({
            name: String(stage.name ?? `Stage ${index + 1}`).slice(0, 60),
            key: String(stage.key ?? stage.name ?? `stage-${index + 1}`).toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40),
            order: stage.order !== undefined ? num(stage.order, "order", { min: 0 }) : index,
            probability: stage.probability !== undefined ? num(stage.probability, "probability", { min: 0, max: 100 }) : 20,
            color: optionalStr(stage.color, 20) ?? "#7438ed",
            isClosedWon: stage.isClosedWon === true,
            isClosedLost: stage.isClosedLost === true,
          })),
        },
      },
      include: { stages: { orderBy: { order: "asc" } } },
    });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "pipeline.created", entityType: "pipeline", entityId: pipeline.id });
    return json({ pipeline }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
