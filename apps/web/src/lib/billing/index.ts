import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/http";

export interface BillingPayload {
  eventId: string;
  type: string;
  data: Record<string, unknown>;
  tenantId?: string | null;
}

/** Assigns a plan and (re)creates the subscription record. Owner-only action. */
export async function assignPlan(tenantId: string, planId: string, days = 30) {
  const [tenant, plan] = await Promise.all([
    prisma.tenant.findUnique({ where: { id: tenantId } }),
    prisma.plan.findUnique({ where: { id: planId } }),
  ]);
  if (!tenant) throw new ApiError("Tenant not found", 404);
  if (!plan) throw new ApiError("Plan not found", 404);

  const now = new Date();
  const end = new Date(now.getTime() + days * 86400_000);
  const existing = await prisma.subscription.findFirst({ where: { tenantId }, orderBy: { createdAt: "desc" } });
  const subscription = existing
    ? await prisma.subscription.update({
        where: { id: existing.id },
        data: { planId, status: "active", currentPeriodStart: now, currentPeriodEnd: end, canceledAt: null },
      })
    : await prisma.subscription.create({
        data: { tenantId, planId, status: "active", currentPeriodStart: now, currentPeriodEnd: end },
      });
  await prisma.tenant.update({ where: { id: tenantId }, data: { planId } });
  return { tenant, plan, subscription };
}

export async function getBillingOverview(tenantId: string) {
  const [tenant, subscription, invoices, usage] = await Promise.all([
    prisma.tenant.findUnique({ where: { id: tenantId }, include: { plan: true } }),
    prisma.subscription.findFirst({ where: { tenantId }, orderBy: { createdAt: "desc" }, include: { plan: true } }),
    prisma.invoice.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.aiUsage.findMany({ where: { tenantId }, orderBy: { period: "desc" }, take: 6 }),
  ]);
  if (!tenant) throw new ApiError("Tenant not found", 404);
  const [users, contacts, leads, automations] = await Promise.all([
    prisma.user.count({ where: { tenantId } }),
    prisma.contact.count({ where: { tenantId, archivedAt: null } }),
    prisma.lead.count({ where: { tenantId, archivedAt: null } }),
    prisma.automation.count({ where: { tenantId } }),
  ]);
  return {
    plan: tenant.plan,
    subscription,
    invoices,
    usage: { users, contacts, leads, automations, ai: usage },
    limits: {
      users: tenant.plan?.maxUsers ?? 0,
      contacts: tenant.plan?.maxContacts ?? 0,
      leads: tenant.plan?.maxLeads ?? 0,
      automations: tenant.plan?.maxAutomations ?? 0,
      aiRequests: tenant.plan?.maxAiRequests ?? 0,
    },
  };
}

/**
 * Idempotent payment event processing. The unique eventId guarantees that a
 * duplicate webhook delivery cannot double-charge, double-extend or duplicate
 * invoices.
 */
export async function processBillingEvent(provider: string, payload: BillingPayload) {
  if (!payload.eventId) throw new ApiError("Billing event is missing an id", 422);

  let event;
  try {
    event = await prisma.billingEvent.create({
      data: {
        provider,
        eventId: payload.eventId,
        type: payload.type,
        tenantId: payload.tenantId ?? null,
        payload: payload.data as Prisma.InputJsonValue,
        status: "received",
      },
    });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") {
      return { duplicate: true, status: "ignored" as const };
    }
    throw err;
  }

  try {
    const data = payload.data;
    const tenantId = payload.tenantId ?? (data.tenantId as string | undefined) ?? (data.metadata as { tenantId?: string } | undefined)?.tenantId ?? null;

    if (tenantId) {
      const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, include: { plan: true } });
      if (!tenant) throw new ApiError("Tenant referenced by billing event does not exist", 422);

      if (/subscription.*(deleted|cancelled|canceled)|subscription.disable/i.test(payload.type)) {
        await prisma.subscription.updateMany({ where: { tenantId, status: { in: ["active", "trialing", "past_due"] } }, data: { status: "canceled", canceledAt: new Date() } });
        await prisma.tenant.update({ where: { id: tenantId }, data: { status: "inactive" } });
      } else if (/subscription.*(updated|create)|subscription.enable/i.test(payload.type)) {
        const status = String((data.status as string) ?? "active");
        const mapped = ["active", "trialing", "past_due", "unpaid", "canceled", "pending"].includes(status) ? status : "active";
        const endRaw = data.currentPeriodEnd ?? data.nextPaymentDate ?? data.next_payment_date;
        const end = endRaw ? new Date(Number(endRaw) * (String(endRaw).length <= 10 ? 1000 : 1)) : new Date(Date.now() + 30 * 86400_000);
        await prisma.subscription.updateMany({ where: { tenantId }, data: { status: mapped as "active", currentPeriodEnd: end } });
        await prisma.tenant.update({ where: { id: tenantId }, data: { status: mapped === "active" || mapped === "trialing" ? "active" : "inactive" } });
      }

      if (/invoice.paid|charge.success|payment.*success/i.test(payload.type)) {
        const amount = Number(data.amount ?? data.amountPaid ?? data.amount_paid ?? 0) / (Number(data.amount ?? 0) > 1000 && provider === "stripe" ? 100 : 1);
        const currency = String(data.currency ?? tenant.currency ?? "USD").toUpperCase();
        const periodEnd = data.currentPeriodEnd ? new Date(Number(data.currentPeriodEnd) * 1000) : new Date(Date.now() + 30 * 86400_000);
        await prisma.invoice.upsert({
          where: { number: `${provider.toUpperCase()}-${payload.eventId}` },
          create: {
            tenantId,
            number: `${provider.toUpperCase()}-${payload.eventId}`,
            amount: amount || Number(tenant.plan?.price ?? 0),
            currency,
            status: "paid",
            periodStart: new Date(),
            periodEnd,
            paidAt: new Date(),
            provider,
            providerInvoiceId: String(data.invoiceId ?? data.reference ?? payload.eventId),
          },
          update: { status: "paid", paidAt: new Date() },
        });
        await prisma.subscription.updateMany({ where: { tenantId }, data: { status: "active", currentPeriodEnd: periodEnd } });
        await prisma.tenant.update({ where: { id: tenantId }, data: { status: "active" } });
      }
    }

    await prisma.billingEvent.update({ where: { id: event.id }, data: { status: "processed" } });
    return { duplicate: false, status: "processed" as const };
  } catch (err) {
    const message = err instanceof Error ? err.message : "processing failed";
    await prisma.billingEvent.update({ where: { id: event.id }, data: { status: "failed", error: message } });
    throw err;
  }
}

export function planPriceLabel(plan: { price: unknown; currency: string; interval: string } | null | undefined): string {
  if (!plan) return "—";
  const amount = Number(plan.price ?? 0);
  return `${plan.currency} ${amount.toFixed(amount % 1 === 0 ? 0 : 2)}/${plan.interval}`;
}
