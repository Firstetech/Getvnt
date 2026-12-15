import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { bool, stringArray } from "@/lib/validation";
import { PLATFORM_EVENTS } from "@/lib/platform-webhooks";
import { audit } from "@/lib/audit";

export const GET = withOwner<{ params: Promise<{ id: string }> }>("api:read", async ({ ctx }) => {
  const { id } = await ctx.params;
  const hook = await prisma.platformWebhook.findUnique({
    where: { id },
  });
  if (!hook) throw new ApiError("Webhook not found", 404);
  return json({
    webhook: {
      id: hook.id,
      name: hook.name,
      url: hook.url,
      events: hook.events,
      isActive: hook.isActive,
      status: hook.isActive ? "active" : "inactive",
      lastDeliveryAt: hook.lastDeliveryAt,
      lastStatus: hook.lastStatus,
      createdAt: hook.createdAt,
      keyPrefix: hook.id.slice(0, 8).toUpperCase(),
    },
  });
});

export const PATCH = withOwner<{ params: Promise<{ id: string }> }>("api:write", async ({ owner, request, ctx }) => {
  const { id } = await ctx.params;
  const hook = await prisma.platformWebhook.findUnique({ where: { id } });
  if (!hook) throw new ApiError("Webhook not found", 404);
  const body = await readJson<Record<string, unknown>>(request);
  const data: Record<string, unknown> = {};
  if (body.name !== undefined) data.name = String(body.name).slice(0, 80);
  if (body.url !== undefined) {
    const url = String(body.url);
    if (!/^https?:\/\//.test(url)) throw new ApiError("Webhook URL must start with http:// or https://", 422);
    data.url = url;
  }
  if (body.events !== undefined) data.events = stringArray(body.events).filter((e) => (PLATFORM_EVENTS as readonly string[]).includes(e));
  if (body.isActive !== undefined) data.isActive = bool(body.isActive, hook.isActive);

  const updated = await prisma.platformWebhook.update({ where: { id }, data });
  await audit({ actorType: "owner", actorId: owner.id, action: "platform_webhook.updated", entityType: "platform_webhook", entityId: id, metadata: { fields: Object.keys(data) } });
  return json({ webhook: { id: updated.id, name: updated.name, url: updated.url, events: updated.events, isActive: updated.isActive } });
});

export const DELETE = withOwner<{ params: Promise<{ id: string }> }>("api:write", async ({ owner, ctx }) => {
  const { id } = await ctx.params;
  const deleted = await prisma.platformWebhook.delete({ where: { id } }).catch(() => null);
  if (!deleted) throw new ApiError("Webhook not found", 404);
  await audit({ actorType: "owner", actorId: owner.id, action: "platform_webhook.deleted", entityType: "platform_webhook", entityId: id, metadata: { name: deleted.name } });
  return json({ deleted: true });
});

export const dynamic = "force-dynamic";