import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { bool, num, oneOf, optionalStr, str } from "@/lib/validation";
import { encryptJson } from "@/lib/crypto";
import { audit } from "@/lib/audit";

const PROVIDERS = ["openai", "anthropic", "google", "azure_openai", "openai_compatible"] as const;

export const GET = withOwner("ai:read", async () => {
  const providers = await prisma.aiProvider.findMany({ orderBy: { createdAt: "asc" } });
  return json({
    providers: providers.map((p) => ({
      id: p.id,
      provider: p.provider,
      label: p.label,
      baseUrl: p.baseUrl,
      model: p.model,
      maxTokens: p.maxTokens,
      temperature: p.temperature,
      isActive: p.isActive,
      isDefault: p.isDefault,
      lastTestedAt: p.lastTestedAt,
      lastTestStatus: p.lastTestStatus,
      lastTestError: p.lastTestError,
      hasApiKey: Boolean(p.apiKeyEnc),
    })),
  });
});

export const POST = withOwner("ai:write", async ({ owner, request }) => {
  const body = await readJson<Record<string, unknown>>(request);
  const provider = oneOf(body.provider, PROVIDERS, "provider");
  const label = str(body.label, "Label", { min: 1, max: 80 });
  const apiKey = optionalStr(body.apiKey, 4000) ?? "";
  const baseUrl = optionalStr(body.baseUrl, 500);
  if (provider === "openai_compatible" && !baseUrl) throw new ApiError("A base URL is required for OpenAI-compatible providers", 422);
  if (baseUrl && !/^https?:\/\//.test(baseUrl)) throw new ApiError("Base URL must start with http:// or https://", 422);
  if (await prisma.aiProvider.findUnique({ where: { provider_label: { provider, label } } })) {
    throw new ApiError("A provider with this label already exists", 409);
  }

  const created = await prisma.aiProvider.create({
    data: {
      provider,
      label,
      baseUrl,
      model: optionalStr(body.model, 120),
      apiKeyEnc: apiKey ? encryptJson({ v: apiKey }) : null,
      maxTokens: body.maxTokens !== undefined ? num(body.maxTokens, "maxTokens", { min: 1, max: 1000000 }) : 1024,
      temperature: body.temperature !== undefined ? num(body.temperature, "temperature", { min: 0, max: 2 }) : 0.7,
      isActive: bool(body.isActive, false),
      isDefault: false,
      lastTestStatus: apiKey ? "untested" : "not_configured",
    },
  });
  await audit({ actorType: "owner", actorId: owner.id, action: "ai_provider.created", entityType: "ai_provider", entityId: created.id, metadata: { provider, label } });
  return json({ provider: { ...created, apiKeyEnc: undefined, hasApiKey: Boolean(created.apiKeyEnc) } }, { status: 201 });
});

export const dynamic = "force-dynamic";
