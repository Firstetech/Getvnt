import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson } from "@/lib/http";
import { processRun } from "@/lib/automation/engine";
import { audit } from "@/lib/audit";

/**
 * Manual test run. It creates a real run with a `test:` idempotency namespace so
 * it never collides with live events, then executes it through the same engine.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "automations", "write");
    const { id } = await params;
    const automation = await prisma.automation.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!automation) return json({ error: "Automation not found" }, { status: 404 });
    const body = await readJson<Record<string, unknown>>(request).catch(() => ({}) as Record<string, unknown>);

    let payload = (body.payload as Record<string, unknown> | undefined) ?? {};
    if (!payload.lead && !payload.deal && !payload.task && !payload.conversation) {
      const lead = await prisma.lead.findFirst({
        where: { tenantId: user.tenantId, archivedAt: null },
        orderBy: { createdAt: "desc" },
        include: { owner: { select: { id: true, firstName: true, lastName: true, email: true } } },
      });
      const tenant = await prisma.tenant.findUnique({ where: { id: user.tenantId }, select: { id: true, name: true } });
      payload = {
        ...payload,
        lead: lead
          ? {
              id: lead.id,
              fullName: lead.fullName,
              email: lead.email,
              phone: lead.phone,
              company: lead.company,
              jobTitle: lead.jobTitle,
              leadSource: lead.leadSource,
              leadStatus: lead.leadStatus,
              leadScore: lead.leadScore,
              ownerId: lead.ownerId,
              value: Number(lead.value ?? 0),
              tags: lead.tags,
            }
          : { id: "test-lead", fullName: "Test Lead", email: "test@example.com", leadSource: "manual", leadStatus: "new", leadScore: 60 },
        tenant: tenant ? { id: tenant.id, name: tenant.name } : { id: user.tenantId, name: "Workspace" },
      };
    }

    const run = await prisma.automationRun.create({
      data: {
        tenantId: user.tenantId,
        automationId: automation.id,
        status: "pending",
        triggerEvent: `manual.test:${automation.trigger}`,
        entityType: "test",
        entityId: (payload.lead as Record<string, unknown> | undefined)?.id ? String((payload.lead as Record<string, unknown>).id) : null,
        idempotencyKey: `${automation.id}:test:${Date.now()}`,
        maxAttempts: 1,
        scheduledFor: new Date(),
        context: payload as Prisma.InputJsonValue,
      },
    });
    const result = await processRun(run.id);
    const finished = await prisma.automationRun.findUnique({ where: { id: run.id }, include: { steps: { orderBy: { createdAt: "asc" } } } });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "automation.tested", entityType: "automation", entityId: automation.id, metadata: { status: result.status } });
    return json({ result, run: finished });
  } catch (err) {
    return errorResponse(err);
  }
}
