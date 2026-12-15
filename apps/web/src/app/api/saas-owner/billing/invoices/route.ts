import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { num, optionalStr } from "@/lib/validation";
import { audit } from "@/lib/audit";

function invoiceNumber(date = new Date()) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `INV-${y}${m}-${rand}`;
}

export const POST = withOwner("billing:write", async ({ owner, request }) => {
  const body = await readJson<Record<string, unknown>>(request);
  const tenantId = String(body.tenantId ?? "");
  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, include: { plan: true } });
  if (!tenant) throw new ApiError("Tenant not found", 404);
  const amount = num(body.amount, "amount", { min: 0 });
  const currency = (optionalStr(body.currency, 3) ?? tenant.currency ?? "USD").toUpperCase();
  const periodStart = body.periodStart ? new Date(String(body.periodStart)) : new Date();
  const periodEnd = body.periodEnd ? new Date(String(body.periodEnd)) : new Date(Date.now() + 30 * 86400_000);
  if (Number.isNaN(periodStart.getTime()) || Number.isNaN(periodEnd.getTime())) throw new ApiError("Invalid billing period", 422);
  if (periodEnd <= periodStart) throw new ApiError("Billing period end must be after the start", 422);

  let number = invoiceNumber();
  for (let attempt = 0; attempt < 5; attempt++) {
    if (!(await prisma.invoice.findUnique({ where: { number } }))) break;
    number = invoiceNumber();
  }

  const invoice = await prisma.invoice.create({
    data: {
      tenantId,
      number,
      amount,
      currency,
      status: "open",
      periodStart,
      periodEnd,
      provider: optionalStr(body.provider, 40),
    },
  });
  await audit({ actorType: "owner", actorId: owner.id, action: "invoice.created", entityType: "invoice", entityId: invoice.id, tenantId, metadata: { number, amount, currency } });
  return json({ invoice: { ...invoice, amount: Number(invoice.amount) } }, { status: 201 });
});

export const dynamic = "force-dynamic";
