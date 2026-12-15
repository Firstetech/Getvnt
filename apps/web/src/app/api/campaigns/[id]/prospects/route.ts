import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, parsePagination } from "@/lib/http";

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    requirePermission(user, "automations", "read");

    const campaign = await prisma.discoveryCampaign.findFirst({
      where: { id: params.id, tenantId: user.tenantId },
    });

    if (!campaign) {
      return errorResponse(new Error("Campaign not found"), 404);
    }

    const url = new URL(request.url);
    const { skip, take } = parsePagination(url);
    const status = url.searchParams.get("status");
    const qualified = url.searchParams.get("qualified");
    const imported = url.searchParams.get("imported");

    const where: any = {
      campaignId: params.id,
      tenantId: user.tenantId,
      ...(status && { extractionStatus: status }),
      ...(qualified !== null && { qualificationScore: qualified === "true" ? { gte: 50 } : { lt: 50 } }),

    };

    if (imported === "true") {
      where.isDuplicate = false;
      where.importedAt = { not: null };
    } else if (imported === "false") {
      where.importedAt = null;
    }

    const [prospects, total] = await Promise.all([
      prisma.discoveryProspect.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: 50,
      }),
      prisma.discoveryProspect.count({ where }),
    ]);

    return json({ prospects, total, page: skip / take + 1, pageSize: take });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";