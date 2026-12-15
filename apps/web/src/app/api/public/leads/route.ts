import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { ApiError, errorResponse, getClientIp, json, readJson } from "@/lib/http";
import { email as emailField, optionalStr, str } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { findIntegrationByCredential } from "@/lib/integrations";
import { createLead } from "@/lib/crm/leads";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Api-Key",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

/**
 * Public, unauthenticated lead capture used by the website widget and public
 * API. Tenant identity comes exclusively from the API key; a request body can
 * never choose its own tenant.
 */
export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    rateLimit(`public-lead:${ip}`, 60, 60_000);
    const apiKey = request.headers.get("x-api-key") ?? "";
    if (!apiKey) throw new ApiError("Missing X-Api-Key header", 401);

    const match = await findIntegrationByCredential(["website", "public_api"], "apiKey", apiKey);
    if (!match) throw new ApiError("Invalid API key", 401);
    rateLimit(`public-lead-key:${match.integrationId}`, 600, 60_000);

    const origin = request.headers.get("origin");
    const allowed = String(match.config.allowedOrigins ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (match.config.allowedOrigins !== undefined && allowed.length > 0) {
      if (origin && !allowed.includes(origin)) throw new ApiError("This origin is not allowed to submit leads", 403);
    }

    const body = await readJson<Record<string, unknown>>(request);
    const fullName = str(body.name ?? body.fullName, "Name", { min: 1, max: 120 });
    const leadEmail = emailField(body.email);
    const source = match.config.phoneNumberId ? "website" : "api";

    const result = await createLead(match.tenantId, {
      fullName,
      email: leadEmail,
      phone: optionalStr(body.phone, 40),
      company: optionalStr(body.company, 160),
      jobTitle: optionalStr(body.jobTitle, 120),
      leadSource: String(body.source ?? source),
      leadStatus: "new",
      tags: Array.isArray(body.tags) ? (body.tags as unknown[]).map(String).slice(0, 20) : [],
      notes: optionalStr(body.message ?? body.notes, 5000),
      sourceUrl: optionalStr(body.sourceUrl, 500),
      metadata: { ...(body.metadata as Record<string, unknown> | undefined), ip, userAgent: request.headers.get("user-agent") ?? null },
      value: 0,
    });

    return json({ ok: true, leadId: result.lead.id, received: true }, { status: 201, headers: CORS_HEADERS });
  } catch (err) {
    const res = errorResponse(err);
    for (const [k, v] of Object.entries(CORS_HEADERS)) res.headers.set(k, v);
    return res;
  }
}

export const dynamic = "force-dynamic";
