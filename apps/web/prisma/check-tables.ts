import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function main() {
  console.log("Checking tables...")
  try {
    const tables = await prisma.$queryRaw`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`
    console.log("Tables found:", tables)
  } catch (error) {
    console.error("Error:", error)
  }
  await prisma.$disconnect()
}

main()
