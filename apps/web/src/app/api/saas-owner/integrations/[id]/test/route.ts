import { prisma } from "@/lib/db";
import { ApiError, json } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { testIntegration, type ProviderKey, PROVIDERS } from "@/lib/integrations";
import { audit } from "@/lib/audit";

export const POST = withOwner<{ params: Promise<{ id: string }> }>("integrations:write", async ({ owner, ctx }) => {
  const { id } = await ctx.params;
  const integration = await prisma.integration.findUnique({ where: { id } });
  if (!integration) throw new ApiError("Integration not found", 404);
  if (!(integration.provider in PROVIDERS)) throw new ApiError("Provider has no verification adapter", 422);
  const result = await testIntegration(integration.tenantId, integration.provider as ProviderKey);
  await audit({
    actorType: "owner",
    actorId: owner.id,
    action: "integration.tested",
    entityType: "integration",
    entityId: id,
    tenantId: integration.tenantId,
    metadata: { provider: integration.provider, ok: result.ok },
  });
  return json({ result, provider: integration.provider });
});

export const dynamic = "force-dynamic";
