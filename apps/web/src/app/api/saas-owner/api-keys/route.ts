import { createHash } from "node:crypto";
import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner, PLATFORM_API_SCOPES } from "@/lib/owner-api";
import { str, stringArray } from "@/lib/validation";
import { randomToken } from "@/lib/crypto";
import { audit } from "@/lib/audit";

function hashKey(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export const GET = withOwner("api:read", async () => {
  const keys = await prisma.platformApiKey.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return json({
    keys: keys.map((k) => ({
      id: k.id,
      name: k.name,
      prefix: k.prefix,
      scopes: k.scopes,
      createdAt: k.createdAt,
      lastUsedAt: k.lastUsedAt,
      revokedAt: k.revokedAt,
    })),
    scopes: PLATFORM_API_SCOPES,
  });
});

export const POST = withOwner("api:write", async ({ owner, request }) => {
  const body = await readJson<Record<string, unknown>>(request);
  const name = str(body.name, "Name", { min: 2, max: 80 });
  const scopes = stringArray(body.scopes).filter((s) => (PLATFORM_API_SCOPES as readonly string[]).includes(s));
  if (scopes.length === 0) throw new ApiError("Select at least one scope", 422);
  const token = `gvnt_sk_${randomToken(24)}`;
  const created = await prisma.platformApiKey.create({
    data: {
      name,
      prefix: `${token.slice(0, 16)}…`,
      keyHash: hashKey(token),
      scopes,
      createdById: owner.id,
    },
  });
  await audit({ actorType: "owner", actorId: owner.id, action: "api_key.created", entityType: "api_key", entityId: created.id, metadata: { name, scopes } });
  // The plaintext token is shown exactly once.
  return json({ key: { id: created.id, name: created.name, prefix: created.prefix, scopes: created.scopes, createdAt: created.createdAt }, token }, { status: 201 });
});

export const dynamic = "force-dynamic";
