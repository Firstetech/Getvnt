import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, parsePagination } from "@/lib/http";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "automations", "read");
    const url = new URL(request.url);
    const { skip, take, page, pageSize } = parsePagination(url, { page: 1, pageSize: 50, max: 200 });
    const status = url.searchParams.get("status");
    const automationId = url.searchParams.get("automationId");
    const where = {
      tenantId: user.tenantId,
      ...(status ? { status: status as "pending" } : {}),
      ...(automationId ? { automationId } : {}),
    };
    const [runs, total] = await Promise.all([
      prisma.automationRun.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: {
          automation: { select: { id: true, name: true, templateKey: true } },
          steps: { orderBy: { createdAt: "asc" } },
        },
      }),
      prisma.automationRun.count({ where }),
    ]);
    return json({ runs, total, page, pageSize });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
