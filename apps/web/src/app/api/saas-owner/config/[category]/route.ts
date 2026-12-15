import { json, readJson, ApiError } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { requireOwnerCapability } from "@/lib/owner-rbac";
import {
  CONFIG_SPECS,
  getPlatformConfigMasked,
  isConfigCategory,
  updatePlatformConfig,
} from "@/lib/owner-config";
import {
  getConfigHistory,
  rollbackConfig,
  clearConfigCache,
} from "@/lib/config-engine";
import { audit } from "@/lib/audit";

export const GET = withOwner<{ params: Promise<{ category: string }> }>(
  "config:read",
  async ({ ctx }) => {
    const { category } = await ctx.params;

    if (!isConfigCategory(category)) {
      throw new ApiError("Unknown configuration category", 404);
    }

    const masked = await getPlatformConfigMasked(category);
    return json({ category, ...masked });
  }
);

export const PATCH = withOwner<{ params: Promise<{ category: string }> }>(
  "config:write",
  async ({ ctx, owner, request }) => {
    const { category } = await ctx.params;

    if (!isConfigCategory(category)) {
      throw new ApiError("Unknown configuration category", 404);
    }

    const body = await readJson<Record<string, unknown>>(request);
    const masked = await updatePlatformConfig(category, body, owner.id);

    // Invalidate cache
    await clearConfigCache(category);

    await audit({
      actorType: "owner",
      actorId: owner.id,
      action: "platform.config_updated",
      entityType: "platform_config",
      entityId: category,
      metadata: { category, keys: Object.keys(body) },
    });

    return json({ category, config: masked.config, secretsConfigured: masked.secretsConfigured });
  }
);

export const dynamic = "force-dynamic";