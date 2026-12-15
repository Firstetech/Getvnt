import { prisma } from "@/lib/db";
import { json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { bool, optionalStr } from "@/lib/validation";
import { audit } from "@/lib/audit";

export const GET = withOwner("settings:read", async () => {
  const [settings, general] = await Promise.all([
    prisma.platformSettings.upsert({ where: { id: "singleton" }, create: { id: "singleton" }, update: {} }),
    prisma.platformConfig.findMany({ where: { category: "general" } }),
  ]);
  return json({
    settings,
    general: Object.fromEntries(general.map((row) => [row.key, row.value])),
  });
});

export const PATCH = withOwner("settings:write", async ({ owner, request }) => {
  const body = await readJson<Record<string, unknown>>(request);
  const data: Record<string, unknown> = {};
  const strings = ["platformName", "supportEmail", "billingProvider", "stripePublishableKey"];
  for (const field of strings) {
    if (body[field] !== undefined) data[field] = optionalStr(body[field], 500);
  }
  if (body.allowPublicRegistration !== undefined) data.allowPublicRegistration = bool(body.allowPublicRegistration, true);
  if (body.maintenanceMode !== undefined) data.maintenanceMode = bool(body.maintenanceMode, false);
  if (body.landingSettings !== undefined) data.landingSettings = body.landingSettings;
  if (body.loginBranding !== undefined) data.loginBranding = body.loginBranding;

  const settings = await prisma.platformSettings.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", ...(data as object) },
    update: data as object,
  });
  await audit({ actorType: "owner", actorId: owner.id, action: "platform.settings_updated", entityType: "platform_settings", entityId: "singleton", metadata: { fields: Object.keys(data) } });
  return json({ settings });
});

export const dynamic = "force-dynamic";
