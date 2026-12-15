import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, parsePagination } from "@/lib/http";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "billing", "read");
    const { searchParams } = new URL(request.url);
    const { page, pageSize } = parsePagination(searchParams);
    const status = searchParams.get("status") ?? undefined;

    const where: Record<string, unknown> = { tenantId: user.tenantId };
    if (status) where.status = status;

    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.invoice.count({ where }),
    ]);

    return json({ invoices, pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";