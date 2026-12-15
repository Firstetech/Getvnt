import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json } from "@/lib/http";
import { listIntegrations } from "@/lib/integrations";
import { entitlementsFromPlan } from "@/lib/entitlements";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const user = await requireUser();
    requirePermission(user, "integrations", "read");
    const [integrations, tenant] = await Promise.all([
      listIntegrations(user.tenantId),
      prisma.tenant.findUnique({ where: { id: user.tenantId }, include: { plan: true } }),
    ]);
    return json({ integrations, entitlements: entitlementsFromPlan(tenant?.plan) });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
