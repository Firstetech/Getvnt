import { prisma } from "@/lib/db";
import { ApiError, json } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { decryptJson, hmacHex } from "@/lib/crypto";
import { audit } from "@/lib/audit";

export const POST = withOwner<{ params: Promise<{ id: string }> }>("api:write", async ({ owner, ctx }) => {
  const { id } = await ctx.params;
  const hook = await prisma.platformWebhook.findUnique({ where: { id } });
  if (!hook) throw new ApiError("Webhook not found", 404);
  const secret = decryptJson<{ v?: string }>(hook.secretEnc).v ?? "";
  const body = JSON.stringify({ event: "test.ping", sentAt: new Date().toISOString(), data: { webhookId: hook.id, name: hook.name } });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  let ok = false;
  let status: number | null = null;
  let error: string | null = null;
  try {
    const res = await fetch(hook.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-GVNT-Event": "test.ping", "X-GVNT-Signature": `sha256=${hmacHex(secret, body)}` },
      body,
      signal: controller.signal,
    });
    status = res.status;
    ok = res.ok;
    if (!ok) error = `HTTP ${res.status}`;
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
  } finally {
    clearTimeout(timer);
  }
  await prisma.platformWebhook.update({
    where: { id },
    data: { lastDeliveryAt: new Date(), lastStatus: ok ? "delivered" : "failed", lastError: error },
  });
  await audit({ actorType: "owner", actorId: owner.id, action: "platform_webhook.tested", entityType: "platform_webhook", entityId: id, metadata: { ok, status } });
  return json({ ok, status, error });
});

export const dynamic = "force-dynamic";
