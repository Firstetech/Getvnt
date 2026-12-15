import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson } from "@/lib/http";
import { str, num, bool } from "@/lib/validation";
import { audit } from "@/lib/audit";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "automations", "read");

    const campaigns = await prisma.discoveryCampaign.findMany({
      where: { tenantId: user.tenantId },
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { prospects: true, jobs: true },
        },
      },
    });

    return json({ campaigns, total: campaigns.length });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "automations", "write");

    const body = await readJson<Record<string, unknown>>(request);

    const name = str(body.name ?? body.title, "Campaign name", { min: 1, max: 100 });
    const industry = str(body.industry, "Industry", { max: 100 });
    const country = str(body.country, "Country", { max: 100 });
    const city = body.city ? str(body.city, "City", { max: 100 }) : undefined;
    const keywords = (Array.isArray(body.keywords) ? body.keywords : [String(body.keywords || "")])
      .filter((k): k is string => typeof k === "string" && k.trim() !== "")
      .map((k) => k.trim().toLowerCase());
    const maxProspects = body.maxProspects ? num(body.maxProspects, "maxProspects", { min: 1, max: 5000 }) : 100;
    const description = body.description ? str(body.description, "Description", { max: 500 }) : undefined;

    const campaign = await prisma.discoveryCampaign.create({
      data: {
        tenantId: user.tenantId,
        name,
        description,
        industry,
        country,
        city,
        keywords,
        maxProspects,
        status: "draft",
      },
    });

    await audit({
      tenantId: user.tenantId,
      action: "campaign.created",
      entityType: "DiscoveryCampaign",
      entityId: campaign.id,
      metadata: { name },
    });

    return json({ campaign }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";