import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson } from "@/lib/http";
import { disconnectIntegration, saveIntegration, testIntegration, type ProviderKey } from "@/lib/integrations";
import { requireFeature } from "@/lib/entitlements";
import { audit } from "@/lib/audit";

const PROVIDER_KEYS: ProviderKey[] = ["smtp", "whatsapp", "meta_instagram", "meta_facebook", "website", "public_api", "webhook", "stripe", "paystack"];

function parseProvider(value: string): ProviderKey {
  if (!PROVIDER_KEYS.includes(value as ProviderKey)) throw Object.assign(new Error("Unknown integration provider"), { status: 404 });
  return value as ProviderKey;
}

export async function POST(request: Request, { params }: { params: Promise<{ provider: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "integrations", "write");
    await requireFeature(user.tenantId, "integrations");
    const { provider } = await params;
    const body = await readJson<Record<string, unknown>>(request);
    const result = await saveIntegration(user.tenantId, parseProvider(provider), body);
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "integration.saved", entityType: "integration", entityId: provider });
    return json(result);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ provider: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "integrations", "write");
    const { provider } = await params;
    await disconnectIntegration(user.tenantId, parseProvider(provider));
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "integration.disconnected", entityType: "integration", entityId: provider });
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
