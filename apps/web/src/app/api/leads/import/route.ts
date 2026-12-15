import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json } from "@/lib/http";
import { importLeadsCsv } from "@/lib/crm/leads";
import { requireFeature, requireWithinLimit } from "@/lib/entitlements";
import { audit } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "leads", "write");
    const contentType = request.headers.get("content-type") ?? "";
    let csv = "";
    if (contentType.includes("application/json")) {
      const body = (await request.json()) as { csv?: string };
      csv = String(body.csv ?? "");
    } else {
      csv = await request.text();
    }
    if (!csv.trim()) return json({ error: "No CSV content provided" }, { status: 422 });
    await requireFeature(user.tenantId, "api");
    await requireWithinLimit(user.tenantId, "leads");
    const result = await importLeadsCsv(user.tenantId, csv, user.id);
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "lead.imported", entityType: "lead", metadata: { created: result.created, duplicates: result.duplicates } });
    return json(result, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
