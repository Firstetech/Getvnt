import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json } from "@/lib/http";
import { getBillingOverview } from "@/lib/billing";

export async function GET() {
  try {
    const user = await requireUser();
    requirePermission(user, "billing", "read");
    const overview = await getBillingOverview(user.tenantId);
    const plans = await prisma.plan.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });
    return json({ ...overview, plans });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
