import { prisma } from "@/lib/db";
import { ApiError, json } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { audit } from "@/lib/audit";

export const GET = withOwner<{ params: Promise<{ id: string }> }>("api:read", async ({ ctx }) => {
  const { id } = await ctx.params;
  const key = await prisma.platformApiKey.findUnique({ where: { id } });
  if (!key) throw new ApiError("API key not found", 404);
  return json({
    key: {
      id: key.id,
      name: key.name,
      keyPrefix: key.prefix,
      scopes: key.scopes,
      status: key.revokedAt ? "revoked" : "active",
      lastUsedAt: key.lastUsedAt,
      createdAt: key.createdAt,
    },
  });
});

export const DELETE = withOwner<{ params: Promise<{ id: string }> }>("api:write", async ({ owner, ctx }) => {
  const { id } = await ctx.params;
  const key = await prisma.platformApiKey.findUnique({ where: { id } });
  if (!key) throw new ApiError("API key not found", 404);
  if (key.revokedAt) return json({ revoked: true, alreadyRevoked: true });
  await prisma.platformApiKey.update({ where: { id }, data: { revokedAt: new Date() } });
  await audit({ actorType: "owner", actorId: owner.id, action: "api_key.revoked", entityType: "api_key", entityId: id, metadata: { name: key.name, prefix: key.prefix } });
  return json({ revoked: true });
});

export const dynamic = "force-dynamic";