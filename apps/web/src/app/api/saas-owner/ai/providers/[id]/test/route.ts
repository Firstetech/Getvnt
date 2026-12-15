import { prisma } from "@/lib/db";
import { ApiError, json } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { decryptJson } from "@/lib/crypto";
import { audit } from "@/lib/audit";

function target(provider: string, baseUrl: string | null, apiKey: string) {
  const base = baseUrl?.replace(/\/$/, "");
  switch (provider) {
    case "openai":
      return { url: `${base || "https://api.openai.com/v1"}/models`, headers: { Authorization: `Bearer ${apiKey}` } as const };
    case "azure_openai":
      return { url: `${base || ""}/models`, headers: { "api-key": apiKey } as const };
    case "anthropic":
      return {
        url: `${base || "https://api.anthropic.com/v1"}/models`,
        headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01" } as const,
      };
    case "google":
      return { url: `${base || "https://generativelanguage.googleapis.com/v1beta"}/models?key=${encodeURIComponent(apiKey)}`, headers: {} as const };
    default:
      if (!base) throw new ApiError("This provider requires a base URL before it can be tested", 422);
      return { url: `${base}/models`, headers: { Authorization: `Bearer ${apiKey}` } as const };
  }
}

export const POST = withOwner<{ params: Promise<{ id: string }> }>("ai:write", async ({ owner, ctx }) => {
  const { id } = await ctx.params;
  const provider = await prisma.aiProvider.findUnique({ where: { id } });
  if (!provider) throw new ApiError("Provider not found", 404);
  const apiKey = decryptJson<{ v?: string }>(provider.apiKeyEnc).v ?? "";
  if (!apiKey) {
    await prisma.aiProvider.update({ where: { id }, data: { lastTestedAt: new Date(), lastTestStatus: "not_configured", lastTestError: "No API key stored" } });
    throw new ApiError("No API key is stored for this provider. Save a key before testing.", 400);
  }

  const { url, headers } = target(provider.provider, provider.baseUrl, apiKey);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  const started = performance.now();
  let ok = false;
  let status: number | null = null;
  let error: string | null = null;

  try {
    const res = await fetch(url, { headers: headers as HeadersInit, signal: controller.signal });
    status = res.status;
    ok = res.ok;
    if (!ok) {
      const text = await res.text().catch(() => "");
      error = `HTTP ${res.status}${text ? `: ${text.slice(0, 200)}` : ""}`;
    }
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
  } finally {
    clearTimeout(timer);
  }

  const latencyMs = Math.round(performance.now() - started);
  const updated = await prisma.aiProvider.update({
    where: { id },
    data: { lastTestedAt: new Date(), lastTestStatus: ok ? "ok" : "failed", lastTestError: error },
  });
  await audit({ actorType: "owner", actorId: owner.id, action: "ai_provider.tested", entityType: "ai_provider", entityId: id, metadata: { ok, status, latencyMs } });

  return json({
    ok,
    httpStatus: status,
    latencyMs,
    error,
    testedAt: updated.lastTestedAt,
    note: "Provider reachability only. Model calls are metered per tenant at request time.",
  });
});

export const dynamic = "force-dynamic";