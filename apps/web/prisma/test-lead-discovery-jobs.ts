/**
 * Test script for Lead Discovery Engine job processing
 * Tests the complete workflow using the actual job processor
 */

import { PrismaClient } from "@prisma/client"
import { processDiscoveryJobs } from "../src/lib/lead-discovery/jobs"

const prisma = new PrismaClient()

async function main() {
  console.log("🧪 Lead Discovery Engine - Job Processing Test\n")
  console.log("=" .repeat(60))

  // Clean up any previous test data
  await prisma.discoveryJob.deleteMany({ where: { id: { contains: "job-test" } } })
  await prisma.discoveryProspect.deleteMany({ where: { id: { contains: "job-test" } } })

  // Get or create a tenant
  let tenant = await prisma.tenant.findFirst()
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: "Acme Corp",
        slug: "acme-corp",
        email: "test@acme.com"
      }
    })
  }
  const tenantId = tenant.id
  console.log(`🏢 Using tenant: ${tenant.name} (${tenantId})`)

  // Create a discovery campaign
  const campaign = await prisma.discoveryCampaign.create({
    data: {
      id: `job-test-campaign-${Date.now()}`,
      tenantId,
      name: "Job Processing Test Campaign",
      description: "Test campaign using actual job processor",
      industry: "SaaS",
      country: "United States",
      keywords: ["CRM", "sales automation"],
      maxProspects: 3,
      status: "queued"
    }
  })
  const campaignId = campaign.id
  console.log(`📋 Created campaign: ${campaign.name} (${campaignId})`)

  // Create AI Config
  await prisma.aiConfig.upsert({
    where: { tenantId },
    update: {},
    create: {
      tenantId,
      provider: "openrouter",
      model: "openai/gpt-4",
      enabled: true
    }
  })
  console.log(`⚙️  Created AI config`)

  // Create Discovery Settings
  await prisma.discoverySettings.upsert({
    where: { tenantId },
    update: {},
    create: {
      tenantId,
      searxngUrl: "http://localhost:8888",
      crawl4aiUrl: "http://localhost:8000",
      enableOpenRouter: true,
      openRouterModel: "meta/llama-3.1-8b-instruct:free",
      maxRetries: 3,
      enableAiQualification: true
    }
  })
  console.log(`🔧 Created discovery settings`)

  // Create mock extraction jobs with pre-created prospects (bypassing actual search/extraction)
  console.log(`\n--- Creating test prospects directly ---`)
  
  const mockProspects = [
    {
      businessName: "JobTest CRM Solutions",
      website: "https://jobtest-crm.com",
      description: "Top-rated CRM for sales teams",
      industry: "SaaS",
      email: "contact@jobtest-crm.com",
      phone: "+1-555-0100",
      location: "San Francisco, CA",
      sourceUrl: "https://jobtest-crm.com",
    },
    {
      businessName: "JobTest Automation Inc",
      website: "https://jobtest-automation.com",
      description: "Sales automation platform",
      industry: "SaaS",
      email: "info@jobtest-automation.com",
      phone: "+1-555-0101",
      location: "New York, NY",
      sourceUrl: "https://jobtest-automation.com",
    },
  ]

  let extractedCount = 0
  for (const prospect of mockProspects) {
    await prisma.discoveryProspect.create({
      data: {
        id: `job-test-prospect-${extractedCount}`,
        tenantId,
        campaignId,
        businessName: prospect.businessName,
        website: prospect.website,
        description: prospect.description,
        industry: prospect.industry,
        email: prospect.email,
        phone: prospect.phone,
        location: prospect.location,
        sourceUrl: prospect.sourceUrl,
        extractionStatus: "completed",
        extractionTimestamp: new Date(),
      }
    })
    extractedCount++
  }
  console.log(`   ✓ Created ${extractedCount} test prospects`)

  // Update campaign stats
  await prisma.discoveryCampaign.update({
    where: { id: campaignId },
    data: {
      totalFound: extractedCount,
      totalExtracted: extractedCount,
      status: "extracting"
    }
  })

  // Create qualify job
  await prisma.discoveryJob.create({
    data: {
      tenantId,
      campaignId,
      type: "qualify",
      status: "pending",
      payload: { url: "test" }
    }
  })
  console.log(`⚡ Created qualify job`)

  // Create dedupe job
  await prisma.discoveryJob.create({
    data: {
      tenantId,
      campaignId,
      type: "dedupe",
      status: "pending",
      payload: {}
    }
  })
  console.log(`⚡ Created dedupe job`)

  // Create import job
  await prisma.discoveryJob.create({
    data: {
      tenantId,
      campaignId,
      type: "import",
      status: "pending",
      payload: { leadSource: "api" }
    }
  })
  console.log(`⚡ Created import job`)

  console.log(`\n--- Processing jobs ---`)
  
  // Process jobs - qualification only (other jobs don't need external services for mock data)
  const result = await processDiscoveryJobs(tenantId, 10)
  console.log(`   Processed jobs: ${result.processed} completed: ${result.completed} failed: ${result.failed}`)

  // Check final state
  const updatedCampaign = await prisma.discoveryCampaign.findUnique({
    where: { id: campaignId }
  })
  
  const qualifiedProspects = await prisma.discoveryProspect.findMany({
    where: { campaignId },
    select: {
      businessName: true,
      qualificationScore: true,
      qualificationLabel: true,
      isDuplicate: true,
      importedAt: true,
    }
  })
  
  const leads = await prisma.lead.findMany({
    where: { tenantId, leadSource: "api" },
    select: { company: true, email: true }
  })

  console.log(`\n📊 Results:`)
  console.log(`   Campaign status: ${updatedCampaign?.status}`)
  console.log(`   Total qualified: ${updatedCampaign?.totalQualified}`)
  console.log(`   Total imported: ${updatedCampaign?.totalImported}`)
  console.log(`   Leads in CRM: ${leads.length}`)

  console.log(`\n${"=".repeat(60)}`)
  console.log(`✅ Job processing test completed!\n`)

  await prisma.$disconnect()
}

main()
  .catch((e) => {
    console.error("❌ Test failed:", e)
    process.exit(1)
  })