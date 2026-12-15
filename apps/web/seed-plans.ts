import { prisma } from "@/lib/db";

async function seed() {
  const plans = [
    {
      key: "free",
      name: "Free",
      description: "Free tier for small teams",
      price: 0,
      currency: "USD",
      interval: "monthly",
      maxUsers: 3,
      maxContacts: 500,
      maxLeads: 1000,
      maxAutomations: 3,
      maxAiRequests: 200,
      isActive: true,
      isCustom: false,
      sortOrder: 1,
    },
    {
      key: "starter",
      name: "Starter",
      description: "Perfect for growing businesses",
      price: 29,
      currency: "USD",
      interval: "monthly",
      maxUsers: 10,
      maxContacts: 5000,
      maxLeads: 10000,
      maxAutomations: 20,
      maxAiRequests: 2000,
      isActive: true,
      isCustom: false,
      sortOrder: 2,
    },
    {
      key: "professional",
      name: "Professional",
      description: "For scaling companies",
      price: 99,
      currency: "USD",
      interval: "monthly",
      maxUsers: 50,
      maxContacts: 50000,
      maxLeads: 100000,
      maxAutomations: 100,
      maxAiRequests: 20000,
      isActive: true,
      isCustom: false,
      sortOrder: 3,
    },
    {
      key: "enterprise",
      name: "Enterprise",
      description: "For large organizations",
      price: 299,
      currency: "USD",
      interval: "monthly",
      maxUsers: 500,
      maxContacts: 500000,
      maxLeads: 1000000,
      maxAutomations: 500,
      maxAiRequests: 200000,
      isActive: true,
      isCustom: false,
      sortOrder: 4,
    },
  ];

  for (const plan of plans) {
    await prisma.plan.upsert({
      where: { key: plan.key },
      update: plan,
      create: plan,
    });
  }

  const allPlans = await prisma.plan.findMany();
  console.log('Plans seeded:', allPlans.map(p => ({ key: p.key, name: p.name })));
}

seed().catch(console.error).finally(() => process.exit());
