import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson } from "@/lib/http";
import { bool, jsonObject, optionalStr } from "@/lib/validation";
import { audit } from "@/lib/audit";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "automations", "read");
    const { id } = await params;
    const automation = await prisma.automation.findFirst({
      where: { id, tenantId: user.tenantId },
      include: {
        runs: {
          orderBy: { createdAt: "desc" },
          take: 50,
          include: { steps: { orderBy: { createdAt: "asc" } } },
        },
      },
    });
    if (!automation) return json({ error: "Automation not found" }, { status: 404 });
    return json({ automation });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "automations", "write");
    const { id } = await params;
    const existing = await prisma.automation.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!existing) return json({ error: "Automation not found" }, { status: 404 });
    const body = await readJson<Record<string, unknown>>(request);
    const automation = await prisma.automation.update({
      where: { id },
      data: {
        ...(body.name !== undefined ? { name: String(body.name).slice(0, 120) } : {}),
        ...(body.description !== undefined ? { description: optionalStr(body.description, 500) } : {}),
        ...(body.trigger !== undefined ? { trigger: String(body.trigger).slice(0, 80) } : {}),
        ...(body.conditions !== undefined ? { conditions: (jsonObject(body.conditions) ?? {}) as Prisma.InputJsonValue } : {}),
        ...(body.actions !== undefined && Array.isArray(body.actions) ? { actions: body.actions as Prisma.InputJsonValue } : {}),
        ...(body.scheduleCron !== undefined ? { scheduleCron: body.scheduleCron ? String(body.scheduleCron).slice(0, 80) : null } : {}),
        ...(body.timezone !== undefined ? { timezone: String(body.timezone).slice(0, 60) } : {}),
        ...(body.isActive !== undefined ? { isActive: bool(body.isActive) } : {}),
        ...(body.isPaused !== undefined ? { isPaused: bool(body.isPaused) } : {}),
        ...(body.maxRetries !== undefined ? { maxRetries: Math.min(10, Math.max(0, Number(body.maxRetries))) } : {}),
      },
    });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "automation.updated", entityType: "automation", entityId: id, metadata: { isActive: automation.isActive, isPaused: automation.isPaused } });
    return json({ automation });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "automations", "delete");
    const { id } = await params;
    const existing = await prisma.automation.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!existing) return json({ error: "Automation not found" }, { status: 404 });
    await prisma.automation.delete({ where: { id } });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "automation.deleted", entityType: "automation", entityId: id });
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
