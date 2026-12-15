import { prisma } from "@/lib/db";

async function test() {
  const plans = await prisma.plan.findMany();
  console.log('Plans:', plans.map(p => ({ key: p.key, name: p.name })));
}

test().catch(console.error).finally(() => process.exit());
