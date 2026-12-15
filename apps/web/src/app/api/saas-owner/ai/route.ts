import { prisma } from "@/lib/db";
import { json } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { getPlatformConfigMasked } from "@/lib/owner-config";
import { periodKey } from "@/lib/entitlements";

export const GET = withOwner("ai:read", async () => {
  const [providers, usage, config, tenants] = await Promise.all([
    prisma.aiProvider.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.aiUsage.findMany({ orderBy: { period: "desc" }, take: 200, include: { tenant: { select: { id: true, name: true, slug: true } } } }),
    getPlatformConfigMasked("ai"),
    prisma.aiConfig.findMany({ select: { tenantId: true, enabled: true, provider: true, model: true } }),
  ]);

  const current = usage.filter((u) => u.period === periodKey());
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
    usage: usage.map((u) => ({
      id: u.id,
      period: u.period,
      requests: u.requests,
      tokens: u.tokens,
      cost: Number(u.cost),
      tenant: u.tenant,
    })),
    totals: {
      period: periodKey(),
      requests: current.reduce((sum, u) => sum + u.requests, 0),
      tokens: current.reduce((sum, u) => sum + u.tokens, 0),
      cost: current.reduce((sum, u) => sum + Number(u.cost), 0),
      tenantsUsingAi: new Set(current.map((u) => u.tenantId)).size,
      tenantsWithAi: tenants.filter((t) => t.enabled).length,
    },
    config: config.config,
    secretsConfigured: config.secretsConfigured,
  });
});

export const dynamic = "force-dynamic";
