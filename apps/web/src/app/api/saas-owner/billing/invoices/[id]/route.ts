import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { oneOf } from "@/lib/validation";
import { audit } from "@/lib/audit";

const STATUSES = ["draft", "open", "paid", "void", "uncollectible"] as const;

export const PATCH = withOwner<{ params: Promise<{ id: string }> }>("billing:write", async ({ owner, request, ctx }) => {
  const { id } = await ctx.params;
  const invoice = await prisma.invoice.findUnique({ where: { id } });
  if (!invoice) throw new ApiError("Invoice not found", 404);
  if (invoice.status === "paid" && invoice.providerInvoiceId) {
    throw new ApiError("This invoice was paid through the billing provider and cannot be edited", 422);
  }
  const body = await readJson<Record<string, unknown>>(request);
  const status = oneOf(body.status, STATUSES, "status");

  const updated = await prisma.invoice.update({
    where: { id },
    data: {
      status,
      paidAt: status === "paid" ? new Date() : status === "open" || status === "draft" ? null : invoice.paidAt,
    },
  });
  await audit({ actorType: "owner", actorId: owner.id, action: `invoice.${status}`, entityType: "invoice", entityId: id, tenantId: invoice.tenantId, metadata: { number: invoice.number, amount: Number(invoice.amount) } });
  return json({ invoice: { ...updated, amount: Number(updated.amount) } });
});

export const dynamic = "force-dynamic";
