import { json, readJson, ApiError } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { importConfig, clearConfigCache } from "@/lib/config-engine";
import { audit } from "@/lib/audit";

export const POST = withOwner("config:write", async ({ owner, request }) => {
  const body = await readJson<{ config: Record<string, Record<string, unknown>> }>(request);

  if (!body.config || typeof body.config !== "object") {
    throw new ApiError("Invalid import data: 'config' object is required", 422);
  }

  const result = await importConfig(body.config, owner.id);

  // Invalidate all cache
  await clearConfigCache();

  await audit({
    actorType: "owner",
    actorId: owner.id,
    action: "platform.config_imported",
    entityType: "platform_config",
    entityId: "import",
    metadata: { categories: Object.keys(body.config as object), imported: result.imported },
  });

  return json({ success: true, ...result });
});

export const dynamic = "force-dynamic";