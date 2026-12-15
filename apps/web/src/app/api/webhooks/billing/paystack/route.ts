import { errorResponse, json } from "@/lib/http";
import { processBillingEvent } from "@/lib/billing";
import { verifyPaystackSignature } from "@/lib/integrations";
import { ApiError } from "@/lib/http";

/** Paystack webhook. HMAC-SHA512 signature verification + idempotent event ids. */
export async function POST(request: Request) {
  try {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) throw new ApiError("Paystack webhooks are not configured", 503);
    const raw = await request.text();
    const signature = request.headers.get("x-paystack-signature");
    if (!verifyPaystackSignature(raw, signature, secret)) throw new ApiError("Invalid Paystack signature", 400);

    const event = JSON.parse(raw) as { event?: string; data?: Record<string, unknown> };
    const data = event.data ?? {};
    const eventId = String(data.id ?? data.reference ?? "");
    if (!eventId || !event.event) throw new ApiError("Malformed Paystack event", 422);
    const metadata = (data.metadata as Record<string, unknown> | undefined) ?? {};
    const tenantId = (metadata.tenantId as string | undefined) ?? null;

    const result = await processBillingEvent("paystack", {
      eventId: `${eventId}:${event.event}`,
      type: event.event,
      tenantId,
      data: { ...data, tenantId, amount: data.amount, currency: data.currency, status: data.status },
    });
    return json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
