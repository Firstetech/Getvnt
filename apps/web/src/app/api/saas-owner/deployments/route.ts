import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { oneOf, optionalStr, str } from "@/lib/validation";
import { audit } from "@/lib/audit";

const MODES = ["shared", "dedicated", "self_hosted"] as const;
const STATUSES = ["planned", "provisioning", "active", "maintenance", "retired"] as const;

export const GET = withOwner("deployments:read", async () => {
  const deployments = await prisma.enterpriseDeployment.findMany({
    orderBy: { createdAt: "desc" },
    include: { tenant: { select: { id: true, name: true, slug: true, status: true } } },
  });
  return json({
    deployments,
    note: "Deployment register maintained by platform staff. Status is administrative metadata, not live infrastructure telemetry.",
  });
});

export const POST = withOwner("deployments:write", async ({ owner, request }) => {
  const body = await readJson<Record<string, unknown>>(request);
  const tenantId = body.tenantId ? String(body.tenantId) : null;
  if (tenantId && !(await prisma.tenant.findUnique({ where: { id: tenantId } }))) throw new ApiError("Tenant not found", 404);
  const created = await prisma.enterpriseDeployment.create({
    data: {
      name: str(body.name, "Name", { min: 2, max: 120 }),
      tenantId,
      mode: oneOf(body.mode, MODES, "mode", "dedicated"),
      region: optionalStr(body.region, 60) ?? "us-east-1",
      hostname: optionalStr(body.hostname, 200),
      status: oneOf(body.status, STATUSES, "status", "planned"),
      notes: optionalStr(body.notes, 1000),
    },
  });
  await audit({ actorType: "owner", actorId: owner.id, action: "deployment.created", entityType: "deployment", entityId: created.id, tenantId, metadata: { name: created.name, mode: created.mode } });
  return json({ deployment: created }, { status: 201 });
});

export const dynamic = "force-dynamic";
