import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { bool, num, optionalStr, oneOf } from "@/lib/validation";
import { audit } from "@/lib/audit";

const INTERVALS = ["monthly", "yearly"] as const;

export const GET = withOwner<{ params: Promise<{ id: string }> }>("plans:read", async ({ ctx }) => {
  const { id } = await ctx.params;
  const plan = await prisma.plan.findUnique({
    where: { id },
    include: { _count: { select: { tenants: true, subscriptions: true } } },
  });
  if (!plan) throw new ApiError("Plan not found", 404);
  return json({ plan: { ...plan, price: Number(plan.price) } });
});

export const PATCH = withOwner<{ params: Promise<{ id: string }> }>("plans:write", async ({ owner, request, ctx }) => {
  const { id } = await ctx.params;
  const existing = await prisma.plan.findUnique({ where: { id } });
  if (!existing) throw new ApiError("Plan not found", 404);
  const body = await readJson<Record<string, unknown>>(request);
  const data: Record<string, unknown> = {};

  if (body.name !== undefined) data.name = String(body.name).slice(0, 80);
  if (body.description !== undefined) data.description = optionalStr(body.description, 300);
  if (body.price !== undefined) data.price = num(body.price, "price", { min: 0 });
  if (body.currency !== undefined) data.currency = String(body.currency).toUpperCase().slice(0, 3);
  if (body.interval !== undefined) data.interval = oneOf(body.interval, INTERVALS, "interval");
  if (body.maxUsers !== undefined) data.maxUsers = num(body.maxUsers, "maxUsers", { min: 1 });
  if (body.maxContacts !== undefined) data.maxContacts = num(body.maxContacts, "maxContacts", { min: 1 });
  if (body.maxLeads !== undefined) data.maxLeads = num(body.maxLeads, "maxLeads", { min: 1 });
  if (body.maxAutomations !== undefined) data.maxAutomations = num(body.maxAutomations, "maxAutomations", { min: 0 });
  if (body.maxAiRequests !== undefined) data.maxAiRequests = num(body.maxAiRequests, "maxAiRequests", { min: 0 });
  if (body.isActive !== undefined) data.isActive = bool(body.isActive, existing.isActive);
  if (body.sortOrder !== undefined) data.sortOrder = num(body.sortOrder, "sortOrder", { min: 0 });
  if (body.entitlements !== undefined) {
    if (typeof body.entitlements !== "object" || body.entitlements === null || Array.isArray(body.entitlements)) {
      throw new ApiError("entitlements must be an object of booleans", 422);
    }
    for (const [key, value] of Object.entries(body.entitlements as Record<string, unknown>)) {
      if (typeof value !== "boolean") throw new ApiError(`entitlement "${key}" must be a boolean`, 422);
    }
    data.entitlements = body.entitlements;
  }
  if (body.features !== undefined) {
    if (!Array.isArray(body.features)) throw new ApiError("features must be an array of strings", 422);
    data.features = body.features.map((v) => String(v).slice(0, 120)).slice(0, 40);
  }

  const plan = await prisma.plan.update({ where: { id }, data });
  await audit({ actorType: "owner", actorId: owner.id, action: "plan.updated", entityType: "plan", entityId: id, metadata: { fields: Object.keys(data) } });
  return json({ plan: { ...plan, price: Number(plan.price) } });
});
