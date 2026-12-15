import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function main() {
  console.log("Testing database connection...")
  try {
    await prisma.$connect()
    console.log("Connected successfully!")
    // Try to query
    const count = await prisma.tenant.count()
    console.log(`Tenant count: ${count}`)
    await prisma.$disconnect()
    console.log("Done!")
  } catch (error) {
    console.error("Error:", error)
    await prisma.$disconnect()
    process.exit(1)
  }
}

main()
