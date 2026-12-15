import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json } from "@/lib/http";
import { audit } from "@/lib/audit";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    requirePermission(user, "automations", "write");

    const body = await request.json();
    const action = body.action as string;

    const campaign = await prisma.discoveryCampaign.findFirst({
      where: { id: params.id, tenantId: user.tenantId },
    });

    if (!campaign) {
      return errorResponse(new Error("Campaign not found"), 404);
    }

    if (action === "start") {
      if (campaign.status !== "draft") {
        return errorResponse(new Error("Only draft campaigns can be started"), 400);
      }

      // Create discovery jobs for this campaign
      await prisma.discoveryJob.create({
        data: {
          tenantId: user.tenantId,
          campaignId: params.id,
          type: "search",
          status: "pending",
          payload: {
            industry: campaign.industry,
            keywords: campaign.keywords,
            country: campaign.country,
            city: campaign.city,
            maxProspects: campaign.maxProspects,
          },
        },
      });

      await prisma.discoveryCampaign.update({
        where: { id: params.id, tenantId: user.tenantId },
        data: {
          status: "queued",
          startedAt: new Date(),
        },
      });

      await audit({
        tenantId: user.tenantId,
        action: "campaign.started",
        entityType: "DiscoveryCampaign",
        entityId: params.id,
      });

      const updated = await prisma.discoveryCampaign.findUnique({
        where: { id: params.id, tenantId: user.tenantId },
      });
      return json({ campaign: updated });
    }

    if (action === "pause") {
      if (campaign.status === "completed" || campaign.status === "cancelled" || campaign.status === "failed") {
        return errorResponse(new Error("Cannot pause a completed campaign"), 400);
      }

      await prisma.discoveryJob.updateMany({
        where: { campaignId: params.id, tenantId: user.tenantId, status: "pending" },
        data: { status: "cancelled" },
      });

      await prisma.discoveryJob.updateMany({
        where: { campaignId: params.id, tenantId: user.tenantId, status: "running" },
        data: { status: "cancelled" },
      });

      const updated = await prisma.discoveryCampaign.update({
        where: { id: params.id, tenantId: user.tenantId },
        data: { status: "cancelled" },
      });

      await audit({
        tenantId: user.tenantId,
        action: "campaign.paused",
        entityType: "DiscoveryCampaign",
        entityId: params.id,
      });

      return json({ campaign: updated });
    }

    if (action === "resume") {
      if (campaign.status !== "cancelled") {
        return errorResponse(new Error("Only cancelled campaigns can be resumed"), 400);
      }

      await prisma.discoveryJob.create({
        data: {
          tenantId: user.tenantId,
          campaignId: params.id,
          type: "search",
          status: "pending",
          payload: {
            industry: campaign.industry,
            keywords: campaign.keywords,
            country: campaign.country,
            city: campaign.city,
            maxProspects: campaign.maxProspects,
            resumedFrom: true,
          },
        },
      });

      const updated = await prisma.discoveryCampaign.update({
        where: { id: params.id, tenantId: user.tenantId },
        data: { status: "queued", startedAt: new Date() },
      });

      await audit({
        tenantId: user.tenantId,
        action: "campaign.resumed",
        entityType: "DiscoveryCampaign",
        entityId: params.id,
      });

      return json({ campaign: updated });
    }

    if (action === "cancel") {
      if (campaign.status === "completed" || campaign.status === "cancelled") {
        return errorResponse(new Error("Campaign is already completed or cancelled"), 400);
      }

      await prisma.discoveryJob.updateMany({
        where: { campaignId: params.id, tenantId: user.tenantId },
        data: { status: "cancelled" },
      });

      const updated = await prisma.discoveryCampaign.update({
        where: { id: params.id, tenantId: user.tenantId },
        data: { status: "cancelled", completedAt: new Date() },
      });

      await audit({
        tenantId: user.tenantId,
        action: "campaign.cancelled",
        entityType: "DiscoveryCampaign",
        entityId: params.id,
      });

      return json({ campaign: updated });
    }

    return errorResponse(new Error("Invalid action. Use: start, pause, resume, or cancel"), 400);
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";