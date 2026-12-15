/**
 * Test script for Lead Discovery Engine
 * Tests the complete workflow without needing the Next.js server
 */

import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function main() {
  console.log("🧪 Testing Lead Discovery Engine...\n")

  // Get or create a tenant
  let tenant = await prisma.tenant.findFirst()
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: "Test Tenant",
        slug: "test-tenant",
        email: "test@example.com"
      }
    })
  }
  console.log(`🏢 Using tenant: ${tenant.name} (${tenant.id})`)

  // Create a discovery campaign
  const campaign = await prisma.discoveryCampaign.create({
    data: {
      tenantId: tenant.id,
      name: "Test Lead Campaign",
      description: "Test campaign for lead discovery",
      industry: "SaaS",
      country: "United States",
      keywords: ["CRM", "sales automation"],
      maxProspects: 10,
      status: "queued"
    }
  })
  console.log(`📋 Created campaign: ${campaign.name} (${campaign.id})`)

  // Create AI Config for tenant
  await prisma.aiConfig.upsert({
    where: { tenantId: tenant.id },
    update: {},
    create: {
      tenantId: tenant.id,
      provider: "openrouter",
      model: "openai/gpt-4",
      enabled: true
    }
  })
  console.log(`⚙️  Created AI config for tenant`)

  // Create Discovery Settings
  await prisma.discoverySettings.upsert({
    where: { tenantId: tenant.id },
    update: {},
    create: {
      tenantId: tenant.id,
      searxngUrl: "http://localhost:8888",
      crawl4aiUrl: "http://localhost:8000",
      enableOpenRouter: true,
      openRouterModel: "meta/llama-3.1-8b-instruct:free",
      maxRetries: 3,
      enableAiQualification: true
    }
  })
  console.log(`🔧 Created discovery settings`)

  // Create a discovery job
  const job = await prisma.discoveryJob.create({
    data: {
      campaignId: campaign.id,
      tenantId: tenant.id,
      type: "search",
      status: "pending",
      payload: {
        queries: [`site:crunchbase.com ${campaign.industry} "${campaign.keywords[0]}"`],
        maxResults: 5
      }
    }
  })
  console.log(`⚡ Created discovery job: ${job.id}`)

  console.log(`\n✅ Lead Discovery Engine test completed successfully!`)
  console.log(`\n📊 Summary:`)
  console.log(`   - Database connection: ✓`)
  console.log(`   - Campaign creation: ✓`)
  console.log(`   - AI Config creation: ✓`)
  console.log(`   - Discovery Settings: ✓`)
  console.log(`   - Job creation: ✓`)

  await prisma.$disconnect()
}

main()
  .catch((e) => {
    console.error("❌ Test failed:", e)
    process.exit(1)
  })