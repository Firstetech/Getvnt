// Database package - exports Prisma client and types
import { PrismaClient } from "@prisma/client";

declare global {
  // Allow global `var` for Prisma client to prevent multiple instances in development
  var prisma: PrismaClient | undefined;
}

// Singleton pattern for Prisma Client
export const prisma =
  global.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query"] : [],
  });

if (process.env.NODE_ENV !== "production") global.prisma = prisma;

// Export types
export type {
  Tenant,
  User,
  Contact,
  Lead,
  Deal,
  Activity,
  Setting,
  Subscription,
  Plan,
  Owner,
} from "@prisma/client";

// Export enums
export {
  TenantStatus,
  UserRole,
  UserStatus,
  ContactStatus,
  LeadSource,
  LeadStatus,
  LeadCategory,
  DealStage,
  ActivityType,
  SubscriptionStatus,
  OwnerStatus,
} from "@prisma/client";

// Database utility functions
export const db = {
  // Tenant operations
  tenant: {
    getBySlug: (slug: string) => prisma.tenant.findUnique({ where: { slug } }),
    getByEmail: (email: string) => prisma.tenant.findUnique({ where: { email } }),
    create: (data: Parameters<typeof prisma.tenant.create>[0]) => prisma.tenant.create(data),
  },

  // User operations
  user: {
    findByEmail: (email: string) => prisma.user.findUnique({ where: { email } }),
    create: (data: Parameters<typeof prisma.user.create>[0]) => prisma.user.create(data),
  },

  // Contact operations
  contact: {
    findByTenant: (tenantId: string) => prisma.contact.findMany({ where: { tenantId } }),
    search: (tenantId: string, query: string) =>
      prisma.contact.findMany({
        where: {
          tenantId,
          OR: [
            { firstName: { contains: query, mode: "insensitive" } },
            { lastName: { contains: query, mode: "insensitive" } },
            { email: { contains: query, mode: "insensitive" } },
            { company: { contains: query, mode: "insensitive" } },
          ],
        },
      }),
  },

  // Lead operations
  lead: {
    findByTenant: (tenantId: string) => prisma.lead.findMany({ where: { tenantId } }),
    getHotLeads: (tenantId: string) =>
      prisma.lead.findMany({ where: { tenantId, qualificationCategory: "hot" } }),
    getLeadsByStatus: (tenantId: string, status: LeadStatus) =>
      prisma.lead.findMany({ where: { tenantId, leadStatus: status } }),
  },

  // Deal operations
  deal: {
    findByTenant: (tenantId: string) => prisma.deal.findMany({ where: { tenantId } }),
    getPipelineValue: (tenantId: string) =>
      prisma.deal.aggregate({
        where: { tenantId, stage: { in: ["prospecting", "qualified", "proposal", "negotiation"] } },
        _sum: { value: true },
      }),
  },

  // Activity operations
  activity: {
    findByTenant: (tenantId: string) =>
      prisma.activity.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" } }),
  },
};