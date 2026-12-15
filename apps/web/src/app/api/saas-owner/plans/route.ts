import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { bool, num, oneOf, optionalStr, str } from "@/lib/validation";
import { ensureDefaultPlans } from "@/lib/plans";
import { audit } from "@/lib/audit";

const INTERVALS = ["monthly", "yearly"] as const;

function entitlements(input: unknown, existing?: unknown): Record<string, boolean> {
  const base = existing && typeof existing === "object" ? (existing as Record<string, boolean>) : {};
  if (input === undefined) return base;
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new ApiError("entitlements must be an object of booleans", 422);
  }
  const out: Record<string, boolean> = { ...base };
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (typeof value !== "boolean") throw new ApiError(`entitlement "${key}" must be a boolean`, 422);
    out[key] = value;
  }
  return out;
}

function featureList(input: unknown): string[] {
  if (input === undefined) return [];
  if (!Array.isArray(input)) throw new ApiError("features must be an array of strings", 422);
  return input.map((v) => String(v).slice(0, 120)).slice(0, 40);
}

export const GET = withOwner("plans:read", async () => {
  await ensureDefaultPlans();
  const plans = await prisma.plan.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { tenants: true, subscriptions: true } } },
  });
  return json({ plans: plans.map((p) => ({ ...p, price: Number(p.price) })) });
});

export const POST = withOwner("plans:write", async ({ owner, request }) => {
  const body = await readJson<Record<string, unknown>>(request);
  const key = str(body.key, "Key", { min: 2, max: 40 }).toLowerCase().replace(/[^a-z0-9_-]+/g, "-");
  if (await prisma.plan.findUnique({ where: { key } })) throw new ApiError("A plan with this key already exists", 409);

  const plan = await prisma.plan.create({
    data: {
      key,
      name: str(body.name, "Name", { min: 1, max: 80 }),
      description: optionalStr(body.description, 300),
      price: body.price !== undefined ? num(body.price, "price", { min: 0 }) : 0,
      currency: body.currency ? String(body.currency).toUpperCase().slice(0, 3) : "USD",
      interval: body.interval ? oneOf(body.interval, INTERVALS, "interval") : "monthly",
      maxUsers: body.maxUsers !== undefined ? num(body.maxUsers, "maxUsers", { min: 1 }) : 3,
      maxContacts: body.maxContacts !== undefined ? num(body.maxContacts, "maxContacts", { min: 1 }) : 500,
      maxLeads: body.maxLeads !== undefined ? num(body.maxLeads, "maxLeads", { min: 1 }) : 1000,
      maxAutomations: body.maxAutomations !== undefined ? num(body.maxAutomations, "maxAutomations", { min: 0 }) : 3,
      maxAiRequests: body.maxAiRequests !== undefined ? num(body.maxAiRequests, "maxAiRequests", { min: 0 }) : 200,
      entitlements: entitlements(body.entitlements) as never,
      features: featureList(body.features) as never,
      isCustom: bool(body.isCustom, false),
      sortOrder: body.sortOrder !== undefined ? num(body.sortOrder, "sortOrder", { min: 0 }) : 99,
    },
  });
  await audit({ actorType: "owner", actorId: owner.id, action: "plan.created", entityType: "plan", entityId: plan.id, metadata: { key, name: plan.name } });
  return json({ plan: { ...plan, price: Number(plan.price) } }, { status: 201 });
});

export const dynamic = "force-dynamic";
