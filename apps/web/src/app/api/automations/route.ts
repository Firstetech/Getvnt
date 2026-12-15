import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson } from "@/lib/http";
import { bool, jsonObject, str } from "@/lib/validation";
import { getTemplate, installTemplate } from "@/lib/automation/templates";
import { requireFeature, requireWithinLimit } from "@/lib/entitlements";
import { audit } from "@/lib/audit";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "automations", "read");
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const automations = await prisma.automation.findMany({
      where: { tenantId: user.tenantId, ...(status === "paused" ? { isPaused: true } : status === "active" ? { isActive: true, isPaused: false } : {}) },
      orderBy: [{ isActive: "desc" }, { updatedAt: "desc" }],
      include: {
        runs: { orderBy: { createdAt: "desc" }, take: 5, select: { id: true, status: true, createdAt: true, error: true } },
        _count: { select: { runs: true } },
      },
    });
    return json({ automations });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "automations", "write");
    await requireFeature(user.tenantId, "automations");
    const body = await readJson<Record<string, unknown>>(request);

    if (body.templateKey) {
      const template = getTemplate(String(body.templateKey));
      const existing = await prisma.automation.findFirst({ where: { tenantId: user.tenantId, templateKey: template.key } });
      if (existing) return json({ automation: existing, alreadyInstalled: true });
      await requireWithinLimit(user.tenantId, "automations");
      const automation = await installTemplate(user.tenantId, template.key, {
        name: body.name ? String(body.name).slice(0, 120) : undefined,
        timezone: body.timezone ? String(body.timezone) : undefined,
      });
      await audit({ tenantId: user.tenantId, actorId: user.id, action: "automation.installed", entityType: "automation", entityId: automation.id, metadata: { templateKey: template.key } });
      return json({ automation }, { status: 201 });
    }

    await requireWithinLimit(user.tenantId, "automations");
    const name = str(body.name, "Automation name", { min: 1, max: 120 });
    const trigger = str(body.trigger, "Trigger", { min: 1, max: 80 });
    const actions = Array.isArray(body.actions) ? body.actions : [];
    if (!actions.length) return json({ error: "At least one action is required" }, { status: 422 });

    const automation = await prisma.automation.create({
      data: {
        tenantId: user.tenantId,
        name,
        description: body.description ? String(body.description).slice(0, 500) : null,
        trigger,
        conditions: (jsonObject(body.conditions) ?? {}) as Prisma.InputJsonValue,
        actions: actions as Prisma.InputJsonValue,
        scheduleCron: body.scheduleCron ? String(body.scheduleCron).slice(0, 80) : null,
        timezone: body.timezone ? String(body.timezone).slice(0, 60) : "UTC",
        isActive: bool(body.isActive, true),
        maxRetries: body.maxRetries !== undefined ? Math.min(10, Math.max(0, Number(body.maxRetries))) : 3,
      },
    });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "automation.created", entityType: "automation", entityId: automation.id });
    return json({ automation }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
