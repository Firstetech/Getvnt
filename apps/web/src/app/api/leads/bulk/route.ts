import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson } from "@/lib/http";
import { bulkUpdateLeads } from "@/lib/crm/leads";
import { audit } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "leads", "write");
    const body = await readJson<Record<string, unknown>>(request);
    const ids = Array.isArray(body.ids) ? (body.ids as unknown[]).map(String).slice(0, 500) : [];
    const action = String(body.action ?? "");
    const result = await bulkUpdateLeads(user.tenantId, ids, action, {
      ownerId: body.ownerId ? String(body.ownerId) : undefined,
      status: body.status ? String(body.status) : undefined,
      tag: body.tag ? String(body.tag) : undefined,
      value: body.value !== undefined ? Number(body.value) : undefined,
    });
    await audit({
      tenantId: user.tenantId,
      actorId: user.id,
      action: `lead.bulk_${action}`,
      entityType: "lead",
      metadata: { ids, count: (result as { count?: number }).count ?? ids.length },
    });
    return json({ result });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
