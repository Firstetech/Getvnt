import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { isManagerial, requirePermission } from "@/lib/rbac";
import { ApiError, errorResponse, json, readJson } from "@/lib/http";
import { optionalStr } from "@/lib/validation";
import { audit } from "@/lib/audit";

const BRANDING_FIELDS = [
  "logoLightUrl",
  "logoDarkUrl",
  "faviconUrl",
  "primaryColor",
  "secondaryColor",
  "accentColor",
  "headingFont",
  "bodyFont",
] as const;

export async function GET() {
  try {
    const user = await requireUser();
    const tenant = await prisma.tenant.findUnique({
      where: { id: user.tenantId },
      include: { plan: true, leadStages: { orderBy: { order: "asc" } }, _count: { select: { users: true, leads: true, contacts: true, automations: true } } },
    });
    if (!tenant) throw new ApiError("Workspace not found", 404);
    return json({ tenant });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    if (!isManagerial(user)) throw new ApiError("Only workspace owners and administrators can change settings", 403);
    requirePermission(user, "settings", "write");
    const body = await readJson<Record<string, unknown>>(request);

    const data: Record<string, unknown> = {};
    if (body.name !== undefined) data.name = String(body.name).trim().slice(0, 120);
    if (body.timezone !== undefined) {
      const tz = String(body.timezone);
      try {
        new Intl.DateTimeFormat("en-US", { timeZone: tz });
      } catch {
        throw new ApiError("Invalid timezone", 422);
      }
      data.timezone = tz;
    }
    if (body.currency !== undefined) data.currency = String(body.currency).toUpperCase().slice(0, 3);
    if (body.domain !== undefined) data.domain = optionalStr(body.domain, 160);
    for (const field of BRANDING_FIELDS) {
      if (body[field] !== undefined) data[field] = optionalStr(body[field], 500);
    }
    if (body.settings !== undefined && typeof body.settings === "object") data.settings = body.settings;

    const tenant = await prisma.tenant.update({ where: { id: user.tenantId }, data });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "tenant.settings_updated", entityType: "tenant", entityId: tenant.id });
    return json({ tenant });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
