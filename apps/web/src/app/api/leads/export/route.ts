import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse } from "@/lib/http";
import { leadsToCsv } from "@/lib/crm/leads";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "leads", "read");
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const leads = await prisma.lead.findMany({
      where: { tenantId: user.tenantId, archivedAt: null, ...(status ? { leadStatus: status } : {}) } as Prisma.LeadWhereInput,
      orderBy: { createdAt: "desc" },
      take: 10000,
      include: { owner: { select: { firstName: true, lastName: true } } },
    });
    const csv = leadsToCsv(leads as unknown as Record<string, unknown>[]);
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="leads-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
