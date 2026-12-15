import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson } from "@/lib/http";
import { audit } from "@/lib/audit";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    requirePermission(user, "automations", "write");

    const body = await readJson<{ prospectIds?: string[]; importAll?: boolean }>(request);
    const { prospectIds, importAll } = body;

    const campaign = await prisma.discoveryCampaign.findFirst({
      where: { id: params.id, tenantId: user.tenantId },
    });

    if (!campaign) {
      return errorResponse(new Error("Campaign not found"), 404);
    }

    const qualifiedProspects = await prisma.discoveryProspect.findMany({
      where: {
        campaignId: params.id,
        tenantId: user.tenantId,
        ...(importAll ? {} : { id: { in: prospectIds || [] } }),
        qualificationScore: { gte: 50 },
        isDuplicate: false,
        importedAt: null,
      },
      take: 100,
    });

    if (!qualifiedProspects.length) {
      return json({ imported: 0, message: "No qualified prospects to import" });
    }

    const imported: string[] = [];
    const skipped: string[] = [];

    for (const prospect of qualifiedProspects) {
      // Check for existing lead with same email or business name
      const existingLead = await prisma.lead.findFirst({
        where: {
          tenantId: user.tenantId,
          OR: [
            prospect.email ? { email: prospect.email } : undefined,
            prospect.businessName ? { company: prospect.businessName } : undefined,
          ].filter(Boolean) as { email?: string; company?: string }[],
        },
      });

      if (existingLead) {
        // Mark as duplicate and link to existing lead
        await prisma.discoveryProspect.update({
          where: { id: prospect.id },
          data: {
            isDuplicate: true,
            duplicateOfId: existingLead.id,
            existingLeadId: existingLead.id,
          },
        });
        skipped.push(prospect.id);
        continue;
      }

      // Create new lead
      const lead = await prisma.lead.create({
        data: {
          tenantId: user.tenantId,
          fullName: prospect.businessName ?? "Unknown",
          email: prospect.email ?? "unknown@example.com",
          phone: prospect.phone ?? undefined,
          company: prospect.businessName ?? undefined,
          leadStatus: "new",
          leadSource: "manual",
          sourceUrl: prospect.sourceUrl ?? undefined,
          notes: `Discovered via campaign: ${campaign.name}`,
          ownerId: user.id,
        },
        include: { owner: { select: { id: true, firstName: true, lastName: true, email: true } } },
      });

      // Update prospect as imported
      await prisma.discoveryProspect.update({
        where: { id: prospect.id },
        data: {
          importedAt: new Date(),
          importedById: user.id,
          existingLeadId: lead.id,
        },
      });

      imported.push(lead.id);
    }

    await audit({
      tenantId: user.tenantId,
      action: "campaign.import",
      entityType: "DiscoveryCampaign",
      entityId: params.id,
      metadata: { importedCount: imported.length, skippedCount: skipped.length },
    });

    return json({
      imported: imported.length,
      skipped: skipped.length,
      leadIds: imported,
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";