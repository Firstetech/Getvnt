import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json } from "@/lib/http";
import { testIntegration, type ProviderKey } from "@/lib/integrations";
import { audit } from "@/lib/audit";

const PROVIDERS: ProviderKey[] = ["smtp", "whatsapp", "meta_instagram", "meta_facebook", "website", "public_api", "webhook", "stripe", "paystack"];

export async function POST(_request: Request, { params }: { params: Promise<{ provider: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "integrations", "write");
    const { provider } = await params;
    if (!PROVIDERS.includes(provider as ProviderKey)) return json({ error: "Unknown integration provider" }, { status: 404 });
    const result = await testIntegration(user.tenantId, provider as ProviderKey);
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "integration.tested", entityType: "integration", entityId: provider, metadata: { ok: result.ok } });
    return json(result, { status: result.ok ? 200 : 502 });
  } catch (err) {
    return errorResponse(err);
  }
}
