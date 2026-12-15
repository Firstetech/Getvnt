import { json, ApiError } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { exportPlatformConfig as exportConfig } from "@/lib/config-engine";
import { audit } from "@/lib/audit";

export const GET = withOwner("config:read", async ({ owner }) => {
  const exportDataString = await exportConfig();
  const exportData = JSON.parse(exportDataString);

  await audit({
    actorType: "owner",
    actorId: owner.id,
    action: "platform.config_exported",
    entityType: "platform_config",
    entityId: "export",
    metadata: { categories: Object.keys(exportData.config) },
  });

  return json(exportData);
});

export const dynamic = "force-dynamic";