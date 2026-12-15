import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { bool, num, optionalStr } from "@/lib/validation";
import { encryptJson } from "@/lib/crypto";
import { audit } from "@/lib/audit";

export const PATCH = withOwner<{ params: Promise<{ id: string }> }>("ai:write", async ({ owner, request, ctx }) => {
  const { id } = await ctx.params;
  const existing = await prisma.aiProvider.findUnique({ where: { id } });
  if (!existing) throw new ApiError("Provider not found", 404);
  const body = await readJson<Record<string, unknown>>(request);

  const data: Record<string, unknown> = {};
  if (body.label !== undefined) data.label = String(body.label).slice(0, 80);
  if (body.baseUrl !== undefined) {
    const baseUrl = optionalStr(body.baseUrl, 500);
    if (baseUrl && !/^https?:\/\//.test(baseUrl)) throw new ApiError("Base URL must start with http:// or https://", 422);
    data.baseUrl = baseUrl;
  }
  if (body.model !== undefined) data.model = optionalStr(body.model, 120);
  if (body.maxTokens !== undefined) data.maxTokens = num(body.maxTokens, "maxTokens", { min: 1, max: 1000000 });
  if (body.temperature !== undefined) data.temperature = num(body.temperature, "temperature", { min: 0, max: 2 });
  if (body.isActive !== undefined) data.isActive = bool(body.isActive, existing.isActive);
  if (body.apiKey !== undefined && body.apiKey !== "" && body.apiKey !== "••••••") {
    data.apiKeyEnc = encryptJson({ v: String(body.apiKey) });
    data.lastTestStatus = "untested";
  }

  const ops: Array<Promise<any>> = [prisma.aiProvider.update({ where: { id }, data: data as never })];
  if (body.isDefault === true) {
    ops.push(
      prisma.aiProvider.updateMany({ where: { id: { not: id } }, data: { isDefault: false } }),
      prisma.aiProvider.update({ where: { id }, data: { isDefault: true, isActive: true } }),
    );
  }
  const results = await prisma.$transaction(ops as never);
  const updated = results[0] as typeof existing;

  await audit({ actorType: "owner", actorId: owner.id, action: "ai_provider.updated", entityType: "ai_provider", entityId: id, metadata: { fields: Object.keys(data) } });
  return json({ provider: { ...updated, apiKeyEnc: undefined, hasApiKey: Boolean(updated.apiKeyEnc) } });
});

export const DELETE = withOwner<{ params: Promise<{ id: string }> }>("ai:write", async ({ owner, ctx }) => {
  const { id } = await ctx.params;
  const deleted = await prisma.aiProvider.delete({ where: { id } }).catch(() => null);
  if (!deleted) throw new ApiError("Provider not found", 404);
  await audit({ actorType: "owner", actorId: owner.id, action: "ai_provider.deleted", entityType: "ai_provider", entityId: id, metadata: { provider: deleted.provider, label: deleted.label } });
  return json({ deleted: true });
});

export const dynamic = "force-dynamic";