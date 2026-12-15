import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson, parsePagination } from "@/lib/http";
import { str, num, oneOf, optionalStr, dateOrNull } from "@/lib/validation";
import { audit } from "@/lib/audit";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "analytics", "read");
    const url = new URL(request.url);
    const { page, pageSize } = parsePagination(url);
    const type = url.searchParams.get("type") ?? undefined;
    const period = url.searchParams.get("period") ?? undefined;
    const status = url.searchParams.get("status") ?? undefined;

    const where: Record<string, unknown> = { tenantId: user.tenantId };
    if (type) where.type = type;
    if (period) where.period = period;
    if (status) where.status = status;

    const [goals, total] = await Promise.all([
      prisma.goal.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.goal.count({ where }),
    ]);

    return json({ goals, pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "analytics", "write");
    const body = await readJson<Record<string, unknown>>(request);
    const title = str(body.title, "Title", { min: 1, max: 200 });
    const type = oneOf(body.type, ["revenue", "leads", "deals", "activities", "custom"] as const, "type", "custom");
    const targetValue = num(body.targetValue, "Target Value", { min: 0 });
    const period = oneOf(body.period, ["weekly", "monthly", "quarterly", "yearly"] as const, "period", "monthly");
    const startDate = body.startDate ? new Date(String(body.startDate)) : new Date();
    const endDate = body.endDate ? new Date(String(body.endDate)) : new Date(startDate.getTime() + 30 * 86400000);
    const assigneeId = optionalStr(body.assigneeId) ?? undefined;

    const goal = await prisma.goal.create({
      data: {
        tenantId: user.tenantId,
        title,
        type,
        targetValue,
        currentValue: 0,
        period,
        startDate,
        endDate,
        assigneeId,
        status: "active",
      },
    });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "goal.created", entityType: "goal", entityId: goal.id });
    return json({ goal }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";