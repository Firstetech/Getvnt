import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { email as emailField, oneOf, optionalStr, str } from "@/lib/validation";
import { bootstrapTenant } from "@/lib/tenant-bootstrap";
import { hashPassword } from "@/lib/crypto";
import { installAllTemplates } from "@/lib/automation/templates";
import { audit } from "@/lib/audit";
import { assertPasswordPolicy, getSecurityPolicy } from "@/lib/owner-config";
import { dispatchPlatformEvent } from "@/lib/platform-webhooks";

const STATUSES = ["active", "trial", "suspended", "inactive"] as const;

export const GET = withOwner("tenants:read", async ({ request }) => {
  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  const status = url.searchParams.get("status");
  const planId = url.searchParams.get("planId");
  const tenants = await prisma.tenant.findMany({
    where: {
      ...(status ? { status: status as "active" } : {}),
      ...(planId ? { planId } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { slug: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      plan: true,
      subscriptions: { orderBy: { createdAt: "desc" }, take: 1, include: { plan: true } },
      _count: { select: { users: true, leads: true, contacts: true, deals: true, automations: true } },
    },
  });
  return json({
    tenants: tenants.map((t) => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      email: t.email,
      domain: t.domain,
      status: t.status,
      isDemo: t.isDemo,
      timezone: t.timezone,
      currency: t.currency,
      createdAt: t.createdAt,
      plan: t.plan ? { id: t.plan.id, key: t.plan.key, name: t.plan.name, price: Number(t.plan.price) } : null,
      subscription: t.subscriptions[0]
        ? { status: t.subscriptions[0].status, currentPeriodEnd: t.subscriptions[0].currentPeriodEnd, cancelAtPeriodEnd: t.subscriptions[0].cancelAtPeriodEnd }
        : null,
      counts: t._count,
    })),
  });
});

export const POST = withOwner("tenants:write", async ({ owner, request }) => {
  const body = await readJson<Record<string, unknown>>(request);
  const name = str(body.name, "Workspace name", { min: 2, max: 120 });
  const ownerEmail = emailField(body.email);
  const password = str(body.password, "Password", { min: 8, max: 200 });
  const securityPolicy = await getSecurityPolicy();
  assertPasswordPolicy(password, securityPolicy);
  const planKey = body.planKey ? String(body.planKey) : "starter";
  const status = oneOf(body.status, STATUSES, "status", "active");

  const plan = await prisma.plan.findUnique({ where: { key: planKey } });
  if (!plan) throw new ApiError("Plan not found", 404);
  if (!plan.isActive) throw new ApiError("This plan is not available for new tenants", 422);
  if (await prisma.user.findUnique({ where: { email: ownerEmail } })) throw new ApiError("A user with this email already exists", 409);

  const tenant = await bootstrapTenant({
    name,
    email: ownerEmail,
    planKey,
    isDemo: false,
    timezone: optionalStr(body.timezone, 60) ?? "UTC",
    currency: optionalStr(body.currency, 3) ?? "USD",
  });
  const hash = await hashPassword(password);
  const [firstName, ...rest] = String(body.contactName ?? name).split(" ");
  await prisma.user.create({
    data: {
      tenantId: tenant.id,
      email: ownerEmail,
      passwordHash: hash,
      firstName: firstName || name,
      lastName: rest.join(" ") || null,
      role: "owner",
      status: "active",
    },
  });
  await prisma.tenant.update({ where: { id: tenant.id }, data: { status } });
  await installAllTemplates(tenant.id, tenant.timezone);
  await audit({
    actorType: "owner",
    actorId: owner.id,
    action: "tenant.created",
    entityType: "tenant",
    entityId: tenant.id,
    metadata: { name, planKey, status },
  });
  await dispatchPlatformEvent("tenant.created", { tenantId: tenant.id, name, planKey });
  return json({ tenant }, { status: 201 });
});

export const dynamic = "force-dynamic";
