import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { oneOf, optionalStr } from "@/lib/validation";
import { audit } from "@/lib/audit";

const MODES = ["shared", "dedicated", "self_hosted"] as const;
const STATUSES = ["planned", "provisioning", "active", "maintenance", "retired"] as const;

export const PATCH = withOwner<{ params: Promise<{ id: string }> }>("deployments:write", async ({ owner, request, ctx }) => {
  const { id } = await ctx.params;
  const existing = await prisma.enterpriseDeployment.findUnique({ where: { id } });
  if (!existing) throw new ApiError("Deployment not found", 404);
  const body = await readJson<Record<string, unknown>>(request);
  const data: Record<string, unknown> = {};
  if (body.name !== undefined) data.name = String(body.name).slice(0, 120);
  if (body.mode !== undefined) data.mode = oneOf(body.mode, MODES, "mode");
  if (body.region !== undefined) data.region = optionalStr(body.region, 60) ?? "us-east-1";
  if (body.hostname !== undefined) data.hostname = optionalStr(body.hostname, 200);
  if (body.status !== undefined) data.status = oneOf(body.status, STATUSES, "status");
  if (body.notes !== undefined) data.notes = optionalStr(body.notes, 1000);
  if (body.tenantId !== undefined) {
    const tenantId = body.tenantId ? String(body.tenantId) : null;
    if (tenantId && !(await prisma.tenant.findUnique({ where: { id: tenantId } }))) throw new ApiError("Tenant not found", 404);
    data.tenantId = tenantId;
  }
  const updated = await prisma.enterpriseDeployment.update({ where: { id }, data });
  await audit({ actorType: "owner", actorId: owner.id, action: "deployment.updated", entityType: "deployment", entityId: id, tenantId: updated.tenantId, metadata: { status: updated.status } });
  return json({ deployment: updated });
});

export const DELETE = withOwner<{ params: Promise<{ id: string }> }>("deployments:write", async ({ owner, ctx }) => {
  const { id } = await ctx.params;
  const deleted = await prisma.enterpriseDeployment.delete({ where: { id } }).catch(() => null);
  if (!deleted) throw new ApiError("Deployment not found", 404);
  await audit({ actorType: "owner", actorId: owner.id, action: "deployment.deleted", entityType: "deployment", entityId: id, metadata: { name: deleted.name } });
  return json({ deleted: true });
});

export const dynamic = "force-dynamic";
