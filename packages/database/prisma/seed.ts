import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Create default tenant
  const tenant = await prisma.tenant.upsert({
    where: { slug: "getvnt-demo" },
    update: {},
    create: {
      name: "GETVNT Demo Company",
      slug: "getvnt-demo",
      email: "demo@getvnt.com",
      status: "active",
    },
  });

  // Create default user
  await prisma.user.create({
    data: {
      tenantId: tenant.id,
      email: "admin@getvnt.com",
      passwordHash: "$2b$10$examplehashedpassword", // Don't use in production
      firstName: "Admin",
      lastName: "User",
      role: "admin",
    },
  });

  // Create demo contacts
  await prisma.contact.createMany({
    data: [
      {
        tenantId: tenant.id,
        firstName: "John",
        lastName: "Doe",
        email: "john.doe@acme-corp.com",
        phone: "+1-555-0100",
        company: "Acme Corp",
        jobTitle: "CEO",
        status: "customer",
      },
      {
        tenantId: tenant.id,
        firstName: "Jane",
        lastName: "Smith",
        email: "jane.s@tech-solutions.io",
        phone: "+1-555-0200",
        company: "Tech Solutions",
        jobTitle: "CTO",
        status: "prospect",
      },
      {
        tenantId: tenant.id,
        firstName: "Mike",
        lastName: "Johnson",
        email: "mike@globalsys.com",
        phone: "+1-555-0300",
        company: "Global Systems",
        jobTitle: "Sales Manager",
        status: "lead",
      },
    ],
  });

  console.log("Seed data created successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });