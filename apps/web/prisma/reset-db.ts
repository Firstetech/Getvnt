import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function main() {
  console.log("Resetting database...")
  try {
    // Drop all tables
    await prisma.$executeRaw`DROP SCHEMA IF EXISTS public CASCADE`
    await prisma.$executeRaw`CREATE SCHEMA public`
    console.log("Schema reset complete")
  } catch (error) {
    console.error("Error:", error)
  }
  await prisma.$disconnect()
}

main()
