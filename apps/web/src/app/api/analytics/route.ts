import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json } from "@/lib/http";
import { getAnalytics } from "@/lib/crm/dashboard";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "analytics", "read");
    const url = new URL(request.url);
    const days = Math.min(365, Math.max(7, Number(url.searchParams.get("days") || 30)));
    const analytics = await getAnalytics(user.tenantId, days);
    return json(analytics);
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
