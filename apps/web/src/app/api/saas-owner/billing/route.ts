import { prisma } from "@/lib/db";
import { json } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { getPlatformConfigMasked } from "@/lib/owner-config";

export const GET = withOwner("billing:read", async () => {
  const since = new Date(Date.now() - 180 * 86400_000);
  const [subscriptions, invoices, paidInvoices, provider] = await Promise.all([
    prisma.subscription.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { plan: true, tenant: { select: { id: true, name: true, slug: true, status: true } } },
    }),
    prisma.invoice.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { tenant: { select: { id: true, name: true } } },
    }),
    prisma.invoice.findMany({ where: { status: "paid", paidAt: { gte: since } }, select: { amount: true, paidAt: true, currency: true } }),
    getPlatformConfigMasked("billing"),
  ]);

  const mrr = subscriptions.filter((s) => ["active", "trialing"].includes(s.status)).reduce((sum, s) => sum + Number(s.plan.price), 0);
  const revenueByMonth = new Map<string, number>();
  for (const invoice of paidInvoices) {
    const key = `${invoice.paidAt!.getUTCFullYear()}-${String(invoice.paidAt!.getUTCMonth() + 1).padStart(2, "0")}`;
    revenueByMonth.set(key, (revenueByMonth.get(key) ?? 0) + Number(invoice.amount));
  }

  return json({
    mrr,
    arr: mrr * 12,
    arpu: subscriptions.length > 0 ? mrr / subscriptions.length : 0,
    revenueByMonth: [...revenueByMonth.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, amount]) => ({ month, amount })),
    subscriptions: subscriptions.map((s) => ({
      id: s.id,
      status: s.status,
      currentPeriodStart: s.currentPeriodStart,
      currentPeriodEnd: s.currentPeriodEnd,
      cancelAtPeriodEnd: s.cancelAtPeriodEnd,
      provider: s.provider,
      plan: { id: s.plan.id, name: s.plan.name, price: Number(s.plan.price), currency: s.plan.currency, interval: s.plan.interval },
      tenant: s.tenant,
    })),
    invoices: invoices.map((i) => ({
      id: i.id,
      number: i.number,
      amount: Number(i.amount),
      currency: i.currency,
      status: i.status,
      periodStart: i.periodStart,
      periodEnd: i.periodEnd,
      paidAt: i.paidAt,
      createdAt: i.createdAt,
      tenant: i.tenant,
    })),
    provider: provider.config,
    providerSecrets: provider.secretsConfigured,
  });
});

export const dynamic = "force-dynamic";
