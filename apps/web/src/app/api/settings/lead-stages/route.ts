import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { isManagerial } from "@/lib/rbac";
import { ApiError, errorResponse, json, readJson } from "@/lib/http";
import { bool, num, str } from "@/lib/validation";

export async function GET() {
  try {
    const user = await requireUser();
    const stages = await prisma.leadStageConfig.findMany({ where: { tenantId: user.tenantId }, orderBy: { order: "asc" } });
    return json({ stages });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!isManagerial(user)) throw new ApiError("Only workspace owners and administrators can manage lead stages", 403);
    const body = await readJson<Record<string, unknown>>(request);
    const label = str(body.label, "Label", { min: 1, max: 60 });
    const key = String(body.key ?? label).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);
    const count = await prisma.leadStageConfig.count({ where: { tenantId: user.tenantId } });
    const stage = await prisma.leadStageConfig.create({
      data: {
        tenantId: user.tenantId,
        key,
        label,
        order: body.order !== undefined ? num(body.order, "order", { min: 0 }) : count,
        isClosed: bool(body.isClosed, false),
        isWon: bool(body.isWon, false),
        isLost: bool(body.isLost, false),
      },
    });
    return json({ stage }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
