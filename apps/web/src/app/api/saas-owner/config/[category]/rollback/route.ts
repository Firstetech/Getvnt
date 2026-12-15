import { json, readJson, ApiError } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { isConfigCategory } from "@/lib/owner-config";
import { rollbackConfig, clearConfigCache } from "@/lib/config-engine";
import { audit } from "@/lib/audit";

export const POST = withOwner<{ params: Promise<{ category: string }> }>(
  "config:write",
  async ({ ctx, owner, request }) => {
    const { category } = await ctx.params;

    if (!isConfigCategory(category)) {
      throw new ApiError("Unknown configuration category", 404);
    }

    const body = await readJson<{ version: number }>(request);
    if (!body.version || typeof body.version !== "number") {
      throw new ApiError("Version is required and must be a number", 422);
    }

    const result = await rollbackConfig(category, body.version, owner.id);

    // Invalidate cache
    await clearConfigCache(category);

    await audit({
      actorType: "owner",
      actorId: owner.id,
      action: "platform.config_rolled_back",
      entityType: "platform_config",
      entityId: category,
      metadata: { category, version: body.version },
    });

    return json({ category, ...result });
  }
);

export const dynamic = "force-dynamic";