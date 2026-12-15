import { PrismaClient } from "@prisma/client"
import { randomBytes, scrypt } from "node:crypto"
import { promisify } from "node:util"

const prisma = new PrismaClient()
const scryptAsync = promisify(scrypt)

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex")
  const derived = (await scryptAsync(password, salt, 64)) as Buffer
  return `scrypt$${salt}$${derived.toString("hex")}`
}

async function main() {
  console.log("🌱 Seeding database...")
  
  // Delete everything in the correct order
  await prisma.auditLog.deleteMany()
  await prisma.usageCounter.deleteMany()
  await prisma.billingEvent.deleteMany()
  await prisma.invoice.deleteMany()
  await prisma.subscription.deleteMany()
  await prisma.aiUsage.deleteMany()
  await prisma.knowledgeDocument.deleteMany()
  await prisma.aiConfig.deleteMany()
  await prisma.discoveryProspect.deleteMany()
  await prisma.discoveryJob.deleteMany()
  await prisma.discoveryCampaign.deleteMany()
  await prisma.discoverySettings.deleteMany()
  await prisma.integration.deleteMany()
  await prisma.webhookEndpoint.deleteMany()
  await prisma.optOut.deleteMany()
  await prisma.notification.deleteMany()
  await prisma.invite.deleteMany()
  await prisma.assignmentRule.deleteMany()
  await prisma.task.deleteMany()
  await prisma.activity.deleteMany()
  await prisma.message.deleteMany()
  await prisma.conversation.deleteMany()
  await prisma.automationStep.deleteMany()
  await prisma.automationRun.deleteMany()
  await prisma.automation.deleteMany()
  await prisma.pipelineStage.deleteMany()
  await prisma.pipeline.deleteMany()
  await prisma.leadStageConfig.deleteMany()
  await prisma.deal.deleteMany()
  await prisma.company.deleteMany()
  await prisma.contact.deleteMany()
  await prisma.lead.deleteMany()
  await prisma.session.deleteMany()
  await prisma.ownerSession.deleteMany()
  await prisma.owner.deleteMany()
  await prisma.user.deleteMany({})
  await prisma.plan.deleteMany({})
  await prisma.tenant.deleteMany({})
  
  console.log("✅ Database cleaned!")
  process.exit(0)
}

main()
  .catch((e) => {
    console.error("❌ Clean failed:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
