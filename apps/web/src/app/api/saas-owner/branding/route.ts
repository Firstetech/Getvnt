import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { optionalStr } from "@/lib/validation";
import { audit } from "@/lib/audit";

const FIELDS = [
  "platformName",
  "logoLightUrl",
  "logoDarkUrl",
  "faviconUrl",
  "primaryColor",
  "secondaryColor",
  "accentColor",
  "headingFont",
  "bodyFont",
] as const;

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export const GET = withOwner("branding:read", async () => {
  const settings = await prisma.platformSettings.upsert({ where: { id: "singleton" }, create: { id: "singleton" }, update: {} });
  return json({ settings });
});

export const PATCH = withOwner("branding:write", async ({ owner, request }) => {
  const body = await readJson<Record<string, unknown>>(request);
  const data: Record<string, unknown> = {};
  for (const field of FIELDS) {
    if (body[field] === undefined) continue;
    const value = optionalStr(body[field], field.includes("Url") ? 2_000_000 : 120);
    if (field.endsWith("Color") && value && !HEX.test(value)) throw new ApiError(`${field} must be a hex colour`, 422);
    data[field] = value;
  }
  for (const field of ["landingSettings", "loginBranding"] as const) {
    if (body[field] === undefined) continue;
    if (body[field] !== null && (typeof body[field] !== "object" || Array.isArray(body[field]))) {
      throw new ApiError(`${field} must be an object`, 422);
    }
    data[field] = body[field];
  }

  const settings = await prisma.platformSettings.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", ...(data as object) },
    update: data as object,
  });
  await audit({ actorType: "owner", actorId: owner.id, action: "platform.branding_updated", entityType: "platform_settings", entityId: "singleton", metadata: { fields: Object.keys(data) } });
  return json({ settings });
});

export const dynamic = "force-dynamic";
