import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson } from "@/lib/http";
import { str, oneOf, optionalStr } from "@/lib/validation";
import { audit } from "@/lib/audit";

export async function GET() {
  try {
    const user = await requireUser();
    requirePermission(user, "settings", "read");
    const roles = await prisma.tenantRole.findMany({
      where: { tenantId: user.tenantId },
      orderBy: { createdAt: "asc" },
      include: { _count: { select: { users: true } } },
    });
    return json({ roles });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "settings", "write");
    const body = await readJson<Record<string, unknown>>(request);
    const key = str(body.key, "Key", { min: 1, max: 50 });
    const name = str(body.name, "Name", { min: 1, max: 100 });
    const permissions = body.permissions as Record<string, string[]> | undefined;
    
    const role = await prisma.tenantRole.create({
      data: {
        tenantId: user.tenantId,
        key,
        name,
        permissions: permissions ?? {},
        isSystem: false,
      },
    });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "role.created", entityType: "tenant_role", entityId: role.id });
    return json({ role }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";