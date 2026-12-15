import { prisma } from "./db";
import { decryptJson, hmacHex } from "./crypto";

export const PLATFORM_EVENTS = [
  "tenant.created",
  "tenant.suspended",
  "tenant.reactivated",
  "plan.changed",
  "invoice.paid",
  "ticket.created",
  "announcement.published",
  "backup.completed",
] as const;

export type PlatformEvent = (typeof PLATFORM_EVENTS)[number];

export interface DeliveryResult {
  webhookId: string;
  name: string;
  ok: boolean;
  status?: number;
  error?: string;
}

/**
 * Delivers a real HTTP POST to every active platform webhook subscribed to the
 * event. The body is signed with HMAC-SHA256 (`X-GVNT-Signature: sha256=...`) so
 * receivers can verify authenticity. Failures are recorded, not retried here.
 */
export async function dispatchPlatformEvent(event: PlatformEvent | string, payload: unknown, timeoutMs = 6000): Promise<DeliveryResult[]> {
  const hooks = await prisma.platformWebhook.findMany({ where: { isActive: true } });
  const targets = hooks.filter((h) => h.events.length === 0 || h.events.includes(event));
  const body = JSON.stringify({ event, sentAt: new Date().toISOString(), data: payload });

  const results: DeliveryResult[] = [];
  for (const hook of targets) {
    const secret = decryptJson<{ v?: string }>(hook.secretEnc).v ?? "";
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let ok = false;
    let status: number | undefined;
    let error: string | undefined;
    try {
      const res = await fetch(hook.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-GVNT-Event": String(event),
          "X-GVNT-Signature": `sha256=${hmacHex(secret, body)}`,
        },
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
      where: { id: hook.id },
      data: { lastDeliveryAt: new Date(), lastStatus: ok ? "delivered" : "failed", lastError: error ?? null },
    });
    results.push({ webhookId: hook.id, name: hook.name, ok, status, error });
  }
  return results;
}
