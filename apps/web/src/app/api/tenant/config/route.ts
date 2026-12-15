import { json, readJson, ApiError } from "@/lib/http";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { getTenantConfigMasked, updateTenantConfig } from "@/lib/tenant-config";
import { isConfigCategory } from "@/lib/owner-config";
import { audit } from "@/lib/audit";

async function getTenantId() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get("getvnt_tenant_session")?.value;
  if (!sessionToken) {
    throw new ApiError("Unauthorized", 401);
  }

  const session = await prisma.session.findUnique({
    where: { id: sessionToken },
    include: { user: { select: { id: true, tenantId: true, status: true } } },
  });

  if (!session || session.user.status !== "active" || session.expiresAt < new Date()) {
    throw new ApiError("Unauthorized", 401);
  }

  return { tenantId: session.user.tenantId, userId: session.user.id };
}

export const GET = async () => {
  try {
    const { tenantId } = await getTenantId();
    const config = await getTenantConfigMasked(tenantId);
    return json({ tenantId, ...config });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("Failed to get tenant configuration", 500);
  }
};

export const PATCH = async (request: Request) => {
  try {
    const { tenantId, userId } = await getTenantId();
    const body = await readJson<Record<string, unknown>>(request);

    // Validate categories
    const categories = Object.keys(body);
    for (const category of categories) {
      if (!isConfigCategory(category)) {
        throw new ApiError(`Unknown configuration category: ${category}`, 422);
      }
    }

    const result = await updateTenantConfig(tenantId, body, userId);

    await audit({
      actorType: "user",
      actorId: userId,
      action: "tenant.config_updated",
      entityType: "tenant_config",
      entityId: tenantId,
      metadata: { tenantId, categories, keys: Object.keys(body) },
    });

    return json({ tenantId, categories, keys: Object.keys(body) });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("Failed to update tenant configuration", 500);
  }
};

export const DELETE = async (request: Request) => {
  try {
    const { tenantId, userId } = await getTenantId();
    const body = await readJson<{ key?: string }>(request);
    
    if (!body.key) {
      throw new ApiError("Missing key parameter", 400);
    }

    // Get current settings and remove the key (flat key structure)
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { settings: true },
    });

    if (!tenant?.settings) {
      throw new ApiError("Tenant not found", 404);
    }

    const currentSettings = tenant.settings as Record<string, unknown>;
    
    if (currentSettings[body.key] === undefined) {
      throw new ApiError(`Setting not found: ${body.key}`, 404);
    }

    const { [body.key]: _, ...newSettings } = currentSettings;

    await prisma.tenant.update({
      where: { id: tenantId },
      data: { settings: newSettings as any },
    });

    await audit({
      actorType: "user",
      actorId: userId,
      action: "tenant.config_reset",
      entityType: "tenant_config",
      entityId: tenantId,
      metadata: { tenantId, key: body.key },
    });

    return json({ tenantId, success: true });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("Failed to reset tenant configuration", 500);
  }
};

export const dynamic = "force-dynamic";