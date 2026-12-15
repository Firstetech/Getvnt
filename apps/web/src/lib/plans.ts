import { prisma } from "@/lib/db";

export const DEFAULT_PLANS = [
  {
    key: "starter",
    name: "Starter",
    description: "For solo founders getting organised.",
    price: 19,
    maxUsers: 3,
    maxContacts: 500,
    maxLeads: 1000,
    maxAutomations: 3,
    maxAiRequests: 200,
    sortOrder: 1,
    entitlements: { automations: true, ai: false, conversations: true, integrations: false, api: false, webhooks: false, analytics: true },
    features: ["3 users", "500 contacts", "1,000 leads", "Basic automations", "Email support"],
  },
  {
    key: "growth",
    name: "Growth",
    description: "For growing sales teams.",
    price: 49,
    maxUsers: 10,
    maxContacts: 10000,
    maxLeads: 25000,
    maxAutomations: 25,
    maxAiRequests: 2000,
    sortOrder: 2,
    entitlements: { automations: true, ai: true, conversations: true, integrations: true, api: true, webhooks: true, analytics: true },
    features: ["10 users", "10,000 contacts", "25,000 leads", "All automation templates", "AI employee", "Integrations"],
  },
  {
    key: "professional",
    name: "Professional",
    description: "For high-volume revenue teams.",
    price: 99,
    maxUsers: 25,
    maxContacts: 100000,
    maxLeads: 250000,
    maxAutomations: 100,
    maxAiRequests: 10000,
    sortOrder: 3,
    entitlements: { automations: true, ai: true, conversations: true, integrations: true, api: true, webhooks: true, analytics: true },
    features: ["25 users", "100,000 contacts", "Priority support", "Advanced analytics", "Higher AI limits"],
  },
  {
    key: "enterprise",
    name: "Enterprise / Custom",
    description: "Dedicated or customer-hosted deployment with custom limits.",
    price: 0,
    maxUsers: 1000,
    maxContacts: 10000000,
    maxLeads: 10000000,
    maxAutomations: 1000,
    maxAiRequests: 1000000,
    sortOrder: 4,
    isCustom: true,
    entitlements: { automations: true, ai: true, conversations: true, integrations: true, api: true, webhooks: true, analytics: true },
    features: ["Custom limits", "Dedicated deployment", "SSO-ready architecture", "SLA support"],
  },
] as const;

/** Creates the default plan catalogue once. Safe to call concurrently. */
export async function ensureDefaultPlans() {
  const count = await prisma.plan.count();
  if (count > 0) return;
  for (const plan of DEFAULT_PLANS) {
    await prisma.plan.upsert({
      where: { key: plan.key },
      create: {
        key: plan.key,
        name: plan.name,
        description: plan.description,
        price: plan.price,
        maxUsers: plan.maxUsers,
        maxContacts: plan.maxContacts,
        maxLeads: plan.maxLeads,
        maxAutomations: plan.maxAutomations,
        maxAiRequests: plan.maxAiRequests,
        isCustom: "isCustom" in plan ? Boolean(plan.isCustom) : false,
        sortOrder: plan.sortOrder,
        entitlements: plan.entitlements,
        features: plan.features,
      },
      update: {},
    });
  }
}
