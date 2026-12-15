import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json } from "@/lib/http";
import { getDashboardMetrics } from "@/lib/crm/dashboard";

export async function GET() {
  try {
    const user = await requireUser();
    requirePermission(user, "analytics", "read");
    const metrics = await getDashboardMetrics(user.tenantId);
    return json(metrics);
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
