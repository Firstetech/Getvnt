import { prisma } from "@/lib/db";
import { DEFAULT_STAGES } from "@/lib/crm/deals";
import { ensureDefaultPlans } from "@/lib/plans";

export const DEFAULT_LEAD_STAGES = [
  { key: "new", label: "New", order: 0, isDefault: true },
  { key: "contacted", label: "Contacted", order: 1 },
  { key: "qualified", label: "Qualified", order: 2 },
  { key: "proposal", label: "Proposal", order: 3 },
  { key: "converted", label: "Converted", order: 4, isClosed: true, isWon: true },
  { key: "lost", label: "Lost", order: 5, isClosed: true, isLost: true },
];

export async function bootstrapTenant(input: { name: string; slug?: string; email: string; planKey?: string; isDemo?: boolean; timezone?: string; currency?: string }) {
  await ensureDefaultPlans();
  const baseSlug =
    input.slug ??
    (input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "workspace");
  let slug = baseSlug;
  let suffix = 1;
  while (await prisma.tenant.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${suffix++}`;
  }
  const plan = await prisma.plan.findUnique({ where: { key: input.planKey ?? "starter" } });

  const tenant = await prisma.tenant.create({
    data: {
      name: input.name,
      slug,
      email: input.email.toLowerCase(),
      planId: plan?.id ?? null,
      status: input.isDemo ? "trial" : "active",
      isDemo: input.isDemo ?? false,
      timezone: input.timezone ?? "UTC",
      currency: input.currency ?? "USD",
      leadStages: { create: DEFAULT_LEAD_STAGES },
      pipelines: {
        create: {
          name: "Sales Pipeline",
          isDefault: true,
          stages: {
            create: DEFAULT_STAGES.map((s) => ({
              key: s.key,
              name: s.name,
              order: s.order,
              probability: s.probability,
              color: s.color,
              isClosedWon: Boolean(s.isClosedWon),
              isClosedLost: Boolean(s.isClosedLost),
            })),
          },
        },
      },
      aiConfig: {
        create: {
          enabled: true,
          businessName: input.name,
          businessProfile: `${input.name} uses GETVNT to manage leads, contacts and deals.`,
          tone: "professional",
          handoverEnabled: true,
        },
      },
    },
    include: { plan: true, pipelines: { include: { stages: true } } },
  });

  if (plan) {
    await prisma.subscription.create({
      data: {
        tenantId: tenant.id,
        planId: plan.id,
        status: input.isDemo ? "trialing" : "active",
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 86400_000),
        trialEndsAt: input.isDemo ? new Date(Date.now() + 14 * 86400_000) : null,
      },
    });
  }

  return tenant;
}
