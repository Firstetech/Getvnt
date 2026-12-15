import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { bool, oneOf } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { dispatchPlatformEvent } from "@/lib/platform-webhooks";

const STATUSES = ["trialing", "active", "past_due", "canceled", "unpaid", "pending"] as const;

export const PATCH = withOwner<{ params: Promise<{ id: string }> }>("billing:write", async ({ owner, request, ctx }) => {
  const { id } = await ctx.params;
  const subscription = await prisma.subscription.findUnique({ where: { id } });
  if (!subscription) throw new ApiError("Subscription not found", 404);
  const body = await readJson<Record<string, unknown>>(request);

  const status = body.status !== undefined ? oneOf(body.status, STATUSES, "status") : undefined;
  let periodEnd: Date | undefined;
  if (body.currentPeriodEnd !== undefined) {
    periodEnd = new Date(String(body.currentPeriodEnd));
    if (Number.isNaN(periodEnd.getTime())) throw new ApiError("currentPeriodEnd must be a valid date", 422);
  }
  if (body.extendDays !== undefined) {
    const days = Number(body.extendDays);
    if (!Number.isFinite(days) || days < 1 || days > 730) throw new ApiError("extendDays must be between 1 and 730", 422);
    const base = periodEnd && periodEnd > new Date() ? periodEnd : subscription.currentPeriodEnd > new Date() ? subscription.currentPeriodEnd : new Date();
    periodEnd = new Date(base.getTime() + days * 86400_000);
  }

  const updated = await prisma.subscription.update({
    where: { id },
    data: {
      ...(status ? { status } : {}),
      ...(periodEnd ? { currentPeriodEnd: periodEnd } : {}),
      ...(body.cancelAtPeriodEnd !== undefined ? { cancelAtPeriodEnd: bool(body.cancelAtPeriodEnd, false) } : {}),
    },
  });
  // Keep the denormalised tenant status aligned with an explicit cancellation/suspension.
  if (status === "canceled" || status === "unpaid") {
    await prisma.tenant.update({ where: { id: subscription.tenantId }, data: { status: "inactive" } });
  } else if (status === "active" || status === "trialing") {
    await prisma.tenant.update({ where: { id: subscription.tenantId }, data: { status: "active" } });
  }

  await audit({ actorType: "owner", actorId: owner.id, action: "subscription.updated", entityType: "subscription", entityId: id, tenantId: subscription.tenantId, metadata: { status, periodEnd } });
  await dispatchPlatformEvent("plan.changed", { tenantId: subscription.tenantId, status: updated.status });
  return json({ subscription: updated });
});

export const dynamic = "force-dynamic";
