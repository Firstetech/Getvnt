import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ApiError, errorResponse, getOrigin, json, readJson } from "@/lib/http";
import { audit } from "@/lib/audit";

/**
 * Starts a real checkout with the configured payment provider. If no provider
 * credentials exist, it fails explicitly instead of pretending a payment
 * succeeded.
 */
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!["owner", "admin"].includes(user.role)) throw new ApiError("Only workspace owners can manage billing", 403);
    const body = await readJson<Record<string, unknown>>(request);
    const planKey = String(body.planKey ?? "");
    const plan = await prisma.plan.findUnique({ where: { key: planKey } });
    if (!plan || !plan.isActive) throw new ApiError("Unknown plan", 404);
    if (plan.isCustom) throw new ApiError("Custom plans are arranged with your account manager.", 422);

    const origin = getOrigin(request);
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    const paystackKey = process.env.PAYSTACK_SECRET_KEY;

    if (stripeKey) {
      const form = new URLSearchParams();
      form.set("mode", "subscription");
      form.set("success_url", `${origin}/dashboard/settings/billing?checkout=success`);
      form.set("cancel_url", `${origin}/dashboard/settings/billing?checkout=cancelled`);
      form.set("client_reference_id", user.tenantId);
      form.set("metadata[tenantId]", user.tenantId);
      form.set("metadata[planKey]", plan.key);
      form.set("line_items[0][quantity]", "1");
      form.set("line_items[0][price_data][currency]", plan.currency.toLowerCase());
      form.set("line_items[0][price_data][unit_amount]", String(Math.round(Number(plan.price) * 100)));
      form.set("line_items[0][price_data][recurring][interval]", plan.interval === "yearly" ? "year" : "month");
      form.set("line_items[0][price_data][product_data][name]", `${plan.name} plan`);
      const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers: { Authorization: `Bearer ${stripeKey}`, "Content-Type": "application/x-www-form-urlencoded" },
        body: form,
      });
      const data = (await res.json()) as { url?: string; error?: { message?: string } };
      if (!res.ok || !data.url) throw new ApiError(data.error?.message ?? "Stripe checkout could not be created", 502);
      await audit({ tenantId: user.tenantId, actorId: user.id, action: "billing.checkout_started", entityType: "plan", entityId: plan.id, metadata: { provider: "stripe" } });
      return json({ url: data.url, provider: "stripe" });
    }

    if (paystackKey) {
      const tenant = await prisma.tenant.findUnique({ where: { id: user.tenantId } });
      const res = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: { Authorization: `Bearer ${paystackKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          plan: plan.key,
          amount: Math.round(Number(plan.price) * 100),
          currency: plan.currency,
          callback_url: `${origin}/dashboard/settings/billing?checkout=success`,
          metadata: { tenantId: user.tenantId, planKey: plan.key, businessName: tenant?.name ?? null },
        }),
      });
      const data = (await res.json()) as { status?: boolean; data?: { authorization_url?: string }; message?: string };
      if (!res.ok || !data.status || !data.data?.authorization_url) throw new ApiError(data.message ?? "Paystack checkout could not be created", 502);
      await audit({ tenantId: user.tenantId, actorId: user.id, action: "billing.checkout_started", entityType: "plan", entityId: plan.id, metadata: { provider: "paystack" } });
      return json({ url: data.data.authorization_url, provider: "paystack" });
    }

    throw new ApiError(
      "Online billing is not configured on this deployment. Ask your account manager to activate a plan, or configure Stripe/Paystack keys in the server environment.",
      503,
    );
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
