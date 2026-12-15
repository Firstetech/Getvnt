import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { bool } from "@/lib/validation";
import { audit } from "@/lib/audit";

export const PATCH = withOwner<{ params: Promise<{ id: string }> }>("automations:write", async ({ owner, request, ctx }) => {
  const { id } = await ctx.params;
  const automation = await prisma.automation.findUnique({ where: { id }, include: { tenant: { select: { name: true } } } });
  if (!automation) throw new ApiError("Automation not found", 404);
  const body = await readJson<Record<string, unknown>>(request);
  const isActive = bool(body.isActive, automation.isActive);
  const updated = await prisma.automation.update({ where: { id }, data: { isActive } });
  await audit({
    actorType: "owner",
    actorId: owner.id,
    action: isActive ? "automation.resumed" : "automation.paused",
    entityType: "automation",
    entityId: id,
    tenantId: automation.tenantId,
    metadata: { name: automation.name, tenant: automation.tenant.name },
  });
  return json({ automation: { id: updated.id, name: updated.name, isActive: updated.isActive } });
});

export const dynamic = "force-dynamic";
