import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json } from "@/lib/http";
import { summarize } from "@/lib/crm/conversations";
import { requireFeature } from "@/lib/entitlements";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "conversations", "write");
    await requireFeature(user.tenantId, "ai");
    const { id } = await params;
    const result = await summarize(user.tenantId, id);
    return json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
