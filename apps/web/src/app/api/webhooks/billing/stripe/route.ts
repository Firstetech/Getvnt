import { errorResponse, json } from "@/lib/http";
import { processBillingEvent } from "@/lib/billing";
import { verifyStripeSignature } from "@/lib/integrations";
import { ApiError } from "@/lib/http";

/**
 * Stripe webhook. Signature verification is mandatory; the event id is stored
 * with a unique constraint so retries are idempotent.
 */
export async function POST(request: Request) {
  try {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) throw new ApiError("Stripe webhooks are not configured", 503);
    const raw = await request.text();
    const signature = request.headers.get("stripe-signature");
    if (!verifyStripeSignature(raw, signature, secret)) throw new ApiError("Invalid Stripe signature", 400);

    const event = JSON.parse(raw) as { id: string; type: string; data?: { object?: Record<string, unknown> } };
    if (!event.id || !event.type) throw new ApiError("Malformed Stripe event", 422);
    const object = event.data?.object ?? {};
    const metadata = (object.metadata as Record<string, unknown> | undefined) ?? {};
    const tenantId = (metadata.tenantId as string | undefined) ?? (object.client_reference_id as string | undefined) ?? null;

    const result = await processBillingEvent("stripe", {
      eventId: event.id,
      type: event.type,
      tenantId,
      data: {
        ...object,
        tenantId,
        amount: object.amount_total ?? object.amount_paid ?? object.amount,
        currency: object.currency,
        status: object.status,
        currentPeriodEnd: (object.lines as { data?: { period?: { end?: number } }[] } | undefined)?.data?.[0]?.period?.end,
        invoiceId: object.id,
      },
    });
    return json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
