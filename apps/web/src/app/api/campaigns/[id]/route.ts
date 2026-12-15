import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson } from "@/lib/http";
import { str, num, bool } from "@/lib/validation";
import { audit } from "@/lib/audit";

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    requirePermission(user, "automations", "read");

    const campaign = await prisma.discoveryCampaign.findFirst({
      where: { id: params.id, tenantId: user.tenantId },
      include: {
        prospects: {
          take: 20,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            businessName: true,
            website: true,
            email: true,
            qualificationScore: true,
            qualificationLabel: true,
            extractionStatus: true,
            isDuplicate: true,
            importedAt: true,
          },
        },
        jobs: {
          take: 20,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            type: true,
            status: true,
            attempts: true,
            error: true,
            createdAt: true,
            completedAt: true,
          },
        },
        _count: {
          select: { prospects: true, jobs: true },
        },
      },
    });

    if (!campaign) {
      return errorResponse(new Error("Campaign not found"), 404);
    }

    return json({ campaign });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    requirePermission(user, "automations", "write");

    const body = await readJson<Record<string, unknown>>(request);

    const existing = await prisma.discoveryCampaign.findFirst({
      where: { id: params.id, tenantId: user.tenantId },
    });

    if (!existing) {
      return errorResponse(new Error("Campaign not found"), 404);
    }

    if (existing.status !== "draft") {
      return errorResponse(new Error("Only draft campaigns can be edited"), 400);
    }

    const updateData: Record<string, unknown> = {};

    if (body.name !== undefined) updateData.name = str(body.name!, "Name", { min: 1, max: 100 });
    if (body.description !== undefined) updateData.description = body.description ? str(body.description, "Description", { max: 500 }) : undefined;
    if (body.industry !== undefined) updateData.industry = str(body.industry, "Industry", { max: 100 });
    if (body.country !== undefined) updateData.country = str(body.country, "Country", { max: 100 });
    if (body.city !== undefined) updateData.city = body.city ? str(body.city, "City", { max: 100 }) : undefined;
    if (body.keywords !== undefined) {
      const kw = Array.isArray(body.keywords) ? body.keywords : [body.keywords];
      updateData.keywords = Array.isArray(kw) ? kw.filter((k: unknown): k is string => typeof k === "string" && k.trim() !== "").map((k: string) => k.trim().toLowerCase()) : [];
    }
    if (body.maxProspects !== undefined) updateData.maxProspects = num(body.maxProspects, "maxProspects", { min: 1, max: 5000 });

    const campaign = await prisma.discoveryCampaign.update({
      where: { id: params.id, tenantId: user.tenantId },
      data: updateData,
    });

    await audit({
      tenantId: user.tenantId,
      action: "campaign.updated",
      entityType: "DiscoveryCampaign",
      entityId: campaign.id,
      metadata: { changes: Object.keys(updateData) },
    });

    return json({ campaign });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    requirePermission(user, "automations", "write");

    const campaign = await prisma.discoveryCampaign.findFirst({
      where: { id: params.id, tenantId: user.tenantId },
    });

    if (!campaign) {
      return errorResponse(new Error("Campaign not found"), 404);
    }

    if (campaign.status !== "draft") {
      return errorResponse(new Error("Only draft campaigns can be deleted"), 400);
    }

    // Cancel any pending jobs first
    await prisma.discoveryJob.updateMany({
      where: { campaignId: params.id, status: "pending" },
      data: { status: "cancelled" },
    });

    await prisma.discoveryCampaign.delete({
      where: { id: params.id, tenantId: user.tenantId },
    });

    await audit({
      tenantId: user.tenantId,
      action: "campaign.deleted",
      entityType: "DiscoveryCampaign",
      entityId: params.id,
    });

    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";