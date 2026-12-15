import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { bool } from "@/lib/validation";
import { audit } from "@/lib/audit";

export const PATCH = withOwner<{ params: Promise<{ id: string }> }>("integrations:write", async ({ owner, request, ctx }) => {
  const { id } = await ctx.params;
  const integration = await prisma.integration.findUnique({ where: { id } });
  if (!integration) throw new ApiError("Integration not found", 404);
  const body = await readJson<Record<string, unknown>>(request);
  const isActive = bool(body.isActive, integration.isActive);
  const updated = await prisma.integration.update({ where: { id }, data: { isActive } });
  await audit({
    actorType: "owner",
    actorId: owner.id,
    action: isActive ? "integration.enabled" : "integration.disabled",
    entityType: "integration",
    entityId: id,
    tenantId: integration.tenantId,
    metadata: { provider: integration.provider },
  });
  return json({ integration: { id: updated.id, provider: updated.provider, isActive: updated.isActive } });
});

export const dynamic = "force-dynamic";
