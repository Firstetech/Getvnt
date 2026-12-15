import { prisma } from "@/lib/db";
import {
  SearXNGClient,
  Crawl4AIClient,
  OllamaClient,
  aiQualification,
  generateSearchQueries,
  normalizeAndFilterUrls,
  generateDedupeHash,
  type DiscoveryCriteria,
  type ExtractedProspect,
} from "./index";
import { resolveTenantConfig } from "@/lib/tenant-config";
import type { ExtractionStatus } from "@prisma/client";

export interface ProcessResult {
  processed: number;
  completed: number;
  failed: number;
}

export async function processDiscoveryJobs(
  tenantId?: string,
  limit: number = 50
): Promise<ProcessResult> {
  const jobs = await prisma.discoveryJob.findMany({
    where: {
      status: "pending",
      ...(tenantId ? { tenantId } : {}),
      scheduledFor: { lte: new Date() },
    },
    orderBy: { scheduledFor: "asc" },
    take: limit,
    select: {
      id: true,
      tenantId: true,
      campaignId: true,
      type: true,
      payload: true,
    },
  });

  let processed = 0;
  let completed = 0;
  let failed = 0;

  for (const job of jobs) {
    processed++;
    try {
      await executeJob(job);
      completed++;
    } catch (error) {
      failed++;
      console.error(`Job ${job.id} failed:`, error);
    }
  }

  return { processed, completed, failed };
}

async function executeJob(job: {
  id: string;
  tenantId: string;
  campaignId: string;
  type: string;
  payload: any;
}) {
  const { id, tenantId, campaignId, type, payload } = job;

  await prisma.discoveryJob.update({
    where: { id },
    data: { status: "running", startedAt: new Date() },
  });

  try {
    switch (type) {
      case "search":
        await executeSearchJob(tenantId, campaignId, payload);
        break;
      case "extract":
        await executeExtractJob(tenantId, campaignId, payload);
        break;
      case "qualify":
        await executeQualifyJob(tenantId, campaignId, payload);
        break;
      case "dedupe":
        await executeDedupeJob(tenantId, campaignId, payload);
        break;
      case "import":
        await executeImportJob(tenantId, campaignId, payload);
        break;
      default:
        throw new Error(`Unknown job type: ${type}`);
    }

    await prisma.discoveryJob.update({
      where: { id },
      data: { status: "completed", completedAt: new Date() },
    });
  } catch (error) {
    await prisma.discoveryJob.update({
      where: { id },
      data: {
        status: "failed",
        completedAt: new Date(),
        error: error instanceof Error ? error.message : String(error),
      },
    });
    throw error;
  }
}

async function executeSearchJob(
  tenantId: string,
  campaignId: string,
  payload: any
) {
  const settings = await prisma.discoverySettings.findUnique({
    where: { tenantId },
  });

  const client = new SearXNGClient(
    settings?.searxngUrl ?? process.env.SEARXNG_URL ?? "http://localhost:8888",
    settings?.searchTimeoutMs ?? 30000
  );

  const queries = generateSearchQueries({
    industry: payload.industry,
    country: payload.country,
    city: payload.city,
    keywords: payload.keywords,
    maxProspects: payload.maxProspects ?? 100,
    additionalCriteria: payload.additionalCriteria,
  });

  const allResults: any[] = [];

  for (const query of queries.slice(0, 10)) {
    try {
      const results = await client.search(query);
      allResults.push(...results);
    } catch (error) {
      console.error(`Search failed for query "${query}":`, error);
    }
  }

  // Deduplicate and store URLs for extraction
  const uniqueUrls = [...new Set(allResults.map((r) => r.url))].slice(0, 100);

  // Update campaign with found count and status
  await prisma.discoveryCampaign.update({
    where: { id: campaignId },
    data: { 
      totalFound: allResults.length,
      totalExtracted: 0,
      status: "searching"
    },
  });

  // Create extraction jobs for top URLs
  for (const url of uniqueUrls) {
    await prisma.discoveryJob.create({
      data: {
        tenantId,
        campaignId,
        type: "extract",
        payload: { url },
        status: "pending",
        scheduledFor: new Date(Date.now() + 1000),
      },
    });
  }
}

async function executeExtractJob(
  tenantId: string,
  campaignId: string,
  payload: any
) {
  const settings = await prisma.discoverySettings.findUnique({
    where: { tenantId },
  });

  const client = new Crawl4AIClient(
    settings?.crawl4aiUrl ?? process.env.CRAWL4AI_URL ?? "http://localhost:11235",
    settings?.extractTimeoutMs ?? 120000
  );

  const url = payload.url;
  const result = await client.extract(url);

  if (!result) {
    await prisma.discoveryProspect.create({
      data: {
        tenantId,
        campaignId,
        businessName: "Unknown",
        sourceUrl: url,
        extractionStatus: "failed",
        extractionError: "Extraction failed or returned no data",
      },
    });
    return;
  }

  // Build the prospect data matching the schema
  const prospectData: any = {
    tenantId,
    campaignId,
    businessName: result.businessName,
    sourceUrl: url,
    extractionStatus: "completed",
  };

  // Add optional fields if they exist
  if (result.website) prospectData.website = result.website;
  if (result.description) prospectData.description = result.description;
  if (result.industry) prospectData.industry = result.industry;
  if (result.email) prospectData.email = result.email;
  if (result.phone) prospectData.phone = result.phone;
  if (result.location) prospectData.location = result.location;
  if (result.contactPage) prospectData.contactPage = result.contactPage;
  if (result.socialLinks) prospectData.socialLinks = result.socialLinks;
  if (result.servicesOffered) prospectData.servicesOffered = result.servicesOffered;

  await prisma.discoveryProspect.create(prospectData);

  // Update campaign extracted count and status
  await prisma.discoveryCampaign.update({
    where: { id: campaignId },
    data: { 
      totalExtracted: { increment: 1 },
      status: "extracting"
    },
  });

  // Create qualify job
  await prisma.discoveryJob.create({
    data: {
      tenantId,
      campaignId,
      type: "qualify",
      payload: { url },
      status: "pending",
      scheduledFor: new Date(Date.now() + 1000),
    },
  });

  // Check if all prospects are extracted - if so, create dedupe job
  const campaignForDedupeCheck = await prisma.discoveryCampaign.findUnique({
    where: { id: campaignId },
    select: { totalFound: true, totalExtracted: true },
  });
  if (campaignForDedupeCheck && campaignForDedupeCheck.totalFound > 0 && campaignForDedupeCheck.totalExtracted >= campaignForDedupeCheck.totalFound) {
    await prisma.discoveryJob.create({
      data: {
        tenantId,
        campaignId,
        type: "dedupe",
        payload: {},
        status: "pending",
        scheduledFor: new Date(Date.now() + 5000),
      },
    });
  }
}

async function executeQualifyJob(
  tenantId: string,
  campaignId: string,
  payload: any
) {
  const prospects = await prisma.discoveryProspect.findMany({
    where: { campaignId, qualificationScore: null },
    orderBy: { extractionTimestamp: "asc" },
    take: 10,
  });

  const settings = await prisma.discoverySettings.findUnique({
    where: { tenantId },
  });

  const ollama = new OllamaClient(
    settings?.ollamaUrl ?? undefined,
    settings?.ollamaModel ?? "llama3.1:8b",
    settings?.extractTimeoutMs ?? 120000
  );

  const campaignData = await prisma.discoveryCampaign.findUnique({
    where: { id: campaignId },
  });

  for (const prospect of prospects) {
    try {
      // Use AI qualification (tries OpenRouter, falls back to rule-based)
      const qualification = await aiQualification(
        {
          businessName: prospect.businessName,
          website: prospect.website ?? "",
          description: prospect.description ?? "",
          industry: prospect.industry ?? "",
          email: prospect.email ?? undefined,
          phone: prospect.phone ?? undefined,
          location: prospect.location ?? undefined,
          sourceUrl: prospect.sourceUrl,
          extractedAt: prospect.extractionTimestamp,
        },
        {
          industry: campaignData?.industry ?? "",
          country: campaignData?.country ?? "",
          city: campaignData?.city ?? "",
          keywords: campaignData?.keywords ?? [],
          maxProspects: campaignData?.maxProspects ?? 100,
        }
      );

      await prisma.discoveryProspect.update({
        where: { id: prospect.id },
        data: {
          qualificationScore: qualification.score,
          qualificationLabel: qualification.category,
          qualificationReason: qualification.reasons.join(", "),
          icpMatch: qualification.score >= 70,
        },
      });

      // Update campaign progress and status
      await prisma.discoveryCampaign.update({
        where: { id: campaignId },
        data: {
          totalQualified: {
            increment: 1,
          },
          status: "qualifying"
        },
      });
    } catch (error) {
      console.error(`Qualification failed for prospect ${prospect.id}:`, error);
      await prisma.discoveryProspect.update({
        where: { id: prospect.id },
        data: { extractionError: (error instanceof Error ? error.message : String(error)) || "Qualification failed" },
      });
    }
  }

  // Check if all prospects are qualified - if so, create dedupe job
  const campaignForDedupe = await prisma.discoveryCampaign.findUnique({
    where: { id: campaignId },
    select: { totalExtracted: true },
  });
  if (campaignForDedupe && campaignForDedupe.totalExtracted > 0) {
    const qualifiedCount = await prisma.discoveryProspect.count({
      where: { campaignId, qualificationScore: { not: null } },
    });
    // Check if dedupe job already exists to avoid race conditions
    const existingDedupeJob = await prisma.discoveryJob.findFirst({
      where: { campaignId, type: "dedupe" },
    });
    if (qualifiedCount >= campaignForDedupe.totalExtracted && !existingDedupeJob) {
      await prisma.discoveryJob.create({
        data: {
          tenantId,
          campaignId,
          type: "dedupe",
          payload: {},
          status: "pending",
          scheduledFor: new Date(Date.now() + 5000),
        },
      });
    }
  }
}

async function executeDedupeJob(
  tenantId: string,
  campaignId: string,
  payload: any
) {
  const prospects = await prisma.discoveryProspect.findMany({
    where: { campaignId, isDuplicate: false },
  });

  const seenHashes = new Set<string>();

  for (const prospect of prospects) {
    const hash = generateDedupeHash({
      businessName: prospect.businessName,
      website: prospect.website ?? undefined,
      description: prospect.description ?? "",
      industry: prospect.industry ?? "",
      email: prospect.email ?? undefined,
      phone: prospect.phone ?? undefined,
      location: prospect.location ?? undefined,
      sourceUrl: prospect.sourceUrl,
      extractedAt: prospect.extractionTimestamp,
    });

    if (seenHashes.has(hash)) {
      await prisma.discoveryProspect.update({
        where: { id: prospect.id },
        data: { isDuplicate: true },
      });
    } else {
      seenHashes.add(hash);
    }
  }

  // Update campaign status and create import job
  const campaign = await prisma.discoveryCampaign.update({
    where: { id: campaignId },
    data: { status: "importing" },
  });

  // Create import job for qualified prospects
  await prisma.discoveryJob.create({
    data: {
      tenantId,
      campaignId,
      type: "import",
      payload: { leadSource: "discovery" },
      status: "pending",
      scheduledFor: new Date(Date.now() + 5000),
    },
  });
}

async function executeImportJob(
  tenantId: string,
  campaignId: string,
  payload: any
) {
  const { leadSource = "manual" } = payload;

  const qualifiedProspects = await prisma.discoveryProspect.findMany({
    where: {
      campaignId,
      qualificationScore: { gte: 50 },
      isDuplicate: false,
      existingLeadId: null,
      importedAt: null,
    },
  });

  let importedCount = 0;

  for (const prospect of qualifiedProspects) {
    try {
      // Check for existing lead by email or business name
      const existingLead = await prisma.lead.findFirst({
        where: {
          tenantId,
          OR: [
            prospect.email ? { email: prospect.email } : undefined,
            prospect.businessName ? { company: prospect.businessName } : undefined,
          ].filter(Boolean) as { email?: string; company?: string }[],
        },
      });

      if (existingLead) {
        await prisma.discoveryProspect.update({
          where: { id: prospect.id },
          data: {
            isDuplicate: true,
            existingLeadId: existingLead.id,
            importedAt: new Date(),
          },
        });
        continue;
      }

      // Create lead using existing function
      const { createLead } = await import("@/lib/crm/leads");

      await createLead(tenantId, {
        fullName: prospect.businessName,
        email: prospect.email ?? "unknown@example.com",
        phone: prospect.phone,
        company: prospect.businessName,
        jobTitle: prospect.industry ?? undefined,
        leadSource: leadSource,
        leadStatus: "new",
        sourceUrl: prospect.sourceUrl,
        notes: prospect.description ?? undefined,
      });

      await prisma.discoveryProspect.update({
        where: { id: prospect.id },
        data: {
          importedAt: new Date(),
          importedById: tenantId,
        },
      });

      importedCount++;
    } catch (error) {
      console.error(`Import failed for prospect ${prospect.id}:`, error);
    }
  }

  // Update campaign progress
  await prisma.discoveryCampaign.update({
    where: { id: campaignId },
    data: {
      totalImported: {
        increment: importedCount,
      },
      completedAt: new Date(),
      status: "completed",
    },
  });
}