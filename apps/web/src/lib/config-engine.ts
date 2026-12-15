import { prisma, prismaBatch } from "./db";
import { decryptJson, encryptJson, redactSecrets } from "./crypto";
import { ApiError } from "./http";
import {
  CONFIG_SPECS,
  ConfigCategory,
  getPlatformConfig as getPlatformConfigRaw,
  getPlatformConfigMasked as getPlatformConfigMaskedRaw,
  updatePlatformConfig as updatePlatformConfigRaw,
  parseField,
  defaults,
  isConfigCategory,
} from "./owner-config";

const CONFIG_CACHE_TTL = 60_000; // 1 minute
const configCache = new Map<string, { data: Record<string, unknown>; expires: number }>();

function cacheKey(category: ConfigCategory, scope: "platform" | "tenant", tenantId?: string) {
  return `${scope}:${category}:${tenantId ?? "global"}`;
}

function getCached(category: ConfigCategory, scope: "platform" | "tenant", tenantId?: string) {
  const key = cacheKey(category, scope, tenantId);
  const entry = configCache.get(key);
  if (entry && entry.expires > Date.now()) return entry.data;
  return null;
}

function setCache(category: ConfigCategory, scope: "platform" | "tenant", data: Record<string, unknown>, tenantId?: string) {
  const key = cacheKey(category, scope, tenantId);
  configCache.set(key, { data, expires: Date.now() + CONFIG_CACHE_TTL });
}

function invalidateCache(category?: ConfigCategory, tenantId?: string) {
  if (category) {
    configCache.delete(cacheKey(category, "platform"));
    if (tenantId) configCache.delete(cacheKey(category, "tenant", tenantId));
  } else {
    configCache.clear();
  }
}

/**
 * Get fully resolved platform configuration with caching.
 * Server-side use only - includes decrypted secrets.
 */
export async function getPlatformConfig(category: ConfigCategory): Promise<Record<string, unknown>> {
  const cached = getCached(category, "platform");
  if (cached) return cached;

  const config = await getPlatformConfigRaw(category);
  setCache(category, "platform", config);
  return config;
}

/**
 * Get platform configuration safe for client (secrets masked).
 */
export async function getPlatformConfigMasked(category: ConfigCategory) {
  const cached = getCached(category, "platform");
  if (cached) {
    const secretsConfigured: string[] = [];
    const safe: Record<string, unknown> = {};
    for (const field of CONFIG_SPECS[category]) {
      const value = cached[field.key];
      if (field.kind === "secret") {
        const configured = typeof value === "string" && value.length > 0;
        if (configured) secretsConfigured.push(field.key);
        safe[field.key] = configured ? "••••••" : "";
      } else {
        safe[field.key] = value;
      }
    }
    return { config: safe, secretsConfigured };
  }
  return getPlatformConfigMaskedRaw(category);
}

/**
 * Update platform configuration with versioning and audit.
 */
export async function updatePlatformConfig(
  category: ConfigCategory,
  patch: Record<string, unknown>,
  ownerId: string,
  options?: { reason?: string; skipVersioning?: boolean }
) {
  if (!isConfigCategory(category)) throw new ApiError("Unknown configuration category", 404);

  // Validate all fields before any DB writes
  const specs = CONFIG_SPECS[category];
  const validated: Record<string, unknown> = {};
  for (const field of specs) {
    if (!(field.key in patch)) continue;
    const raw = patch[field.key];
    const isPlaceholder = raw === "••••••" || raw === "";
    if (field.kind === "secret" && isPlaceholder) continue; // keep existing secret
    validated[field.key] = parseField(field, raw);
  }

  // Get current config for versioning
  const currentConfig = await getPlatformConfigRaw(category);
  const versionNumber = await getNextConfigVersion(category);

  // Build the new config snapshot (merge validated patch with current config)
  const newConfigSnapshot: Record<string, unknown> = { ...currentConfig };
  for (const field of specs) {
    if (field.key in validated) {
      newConfigSnapshot[field.key] = field.kind === "secret" 
        ? encryptJson({ v: validated[field.key] as string }) 
        : validated[field.key];
    }
  }

  // Create version record before updating
  if (!options?.skipVersioning) {
    await prisma.configVersion.create({
      data: {
        category,
        key: "_snapshot_",
        version: versionNumber,
        snapshot: newConfigSnapshot as any,
        createdById: ownerId,
        updatedById: ownerId,
        changeReason: options?.reason ?? `Updated ${category} configuration`,
      },
    });
  }

  // Apply updates
  const ops = [];
  for (const field of specs) {
    if (!(field.key in validated)) continue;
    const value = field.kind === "secret" ? encryptJson({ v: validated[field.key] }) : validated[field.key];
    ops.push(
      prismaBatch.platformConfig.upsert({
        where: { category_key: { category, key: field.key } },
        create: { category, key: field.key, value: value as any, isSecret: field.kind === "secret", updatedById: ownerId },
        update: { value: value as any, isSecret: field.kind === "secret", updatedById: ownerId },
      })
    );
  }

  if (ops.length > 0) {
    await prismaBatch.$transaction(ops);
  }

  // Invalidate cache
  invalidateCache(category);

  // Audit log
  const { audit } = await import("./audit");
  await audit({
    actorType: "owner",
    actorId: ownerId,
    action: `platform.config_updated`,
    entityType: "platform_config",
    entityId: category,
    metadata: { category, keys: Object.keys(validated), version: versionNumber, reason: options?.reason },
  });

  return getPlatformConfigMasked(category);
}

/**
 * Get the next version number for a category.
 */
async function getNextConfigVersion(category: ConfigCategory): Promise<number> {
  const latest = await prisma.configVersion.findFirst({
    where: { category },
    orderBy: { version: "desc" },
    select: { version: true },
  });
  return (latest?.version ?? 0) + 1;
}

/**
 * List configuration versions for a category.
 */
export async function listConfigVersions(category: ConfigCategory, limit = 50) {
  return prisma.configVersion.findMany({
    where: { category },
    orderBy: { version: "desc" },
    take: limit,
    select: {
      id: true,
      version: true,
      changeReason: true,
      updatedById: true,
      createdAt: true,
    },
  });
}

/**
 * Get a specific configuration version snapshot.
 */
export async function getConfigVersion(category: ConfigCategory, version: number) {
  const record = await prisma.configVersion.findFirst({
    where: { category, version, key: "_snapshot_" },
    orderBy: { version: "desc" },
  });
  if (!record) return null;

  // Mask secrets in snapshot
  const masked: Record<string, unknown> = {};
  for (const field of CONFIG_SPECS[category]) {
    const value = (record.snapshot as Record<string, unknown>)[field.key];
    if (field.kind === "secret") {
      masked[field.key] = typeof value === "string" && value.length > 0 ? "••••••" : "";
    } else {
      masked[field.key] = value;
    }
  }
  return {
    id: record.id,
    category: record.category,
    version: record.version,
    snapshot: masked,
    changeReason: record.changeReason,
    updatedById: record.updatedById,
    createdAt: record.createdAt,
  };
}

/**
 * Rollback configuration to a previous version.
 */
export async function rollbackConfigVersion(category: ConfigCategory, version: number, ownerId: string, reason?: string) {
  const versionRecord = await getConfigVersion(category, version);
  if (!versionRecord) throw new ApiError("Configuration version not found", 404);

  // Convert masked snapshot back to full values (secrets will remain encrypted in DB)
  const patch: Record<string, unknown> = {};
  for (const field of CONFIG_SPECS[category]) {
    const value = versionRecord.snapshot[field.key];
    if (value !== "••••••" && value !== "") {
      patch[field.key] = value;
    }
  }

  await updatePlatformConfig(category, patch, ownerId, {
    reason: reason ?? `Rollback to version ${version}`,
    skipVersioning: false,
  });

  return getPlatformConfigMasked(category);
}

/**
 * Export configuration for backup/migration.
 */
export async function exportPlatformConfig(categories?: ConfigCategory[]): Promise<string> {
  const cats = categories ?? (Object.keys(CONFIG_SPECS) as ConfigCategory[]);
  const exportData: Record<string, Record<string, unknown>> = {};

  for (const category of cats) {
    const config = await getPlatformConfigRaw(category);
    // Don't export actual secret values - only mask
    const masked: Record<string, unknown> = {};
    for (const field of CONFIG_SPECS[category]) {
      const value = config[field.key];
      if (field.kind === "secret") {
        masked[field.key] = typeof value === "string" && value.length > 0 ? "••••••" : "";
      } else {
        masked[field.key] = value;
      }
    }
    exportData[category] = masked;
  }

  return JSON.stringify({
    exportedAt: new Date().toISOString(),
    version: 1,
    config: exportData,
  }, null, 2);
}

/**
 * Import configuration from backup.
 */
export async function importPlatformConfig(jsonOrObject: string | Record<string, Record<string, unknown>>, ownerId: string, options?: { dryRun?: boolean }): Promise<{ imported: string[]; errors: string[] }> {
  let data: { config: Record<string, Record<string, unknown>> };
  try {
    data = typeof jsonOrObject === "string" ? JSON.parse(jsonOrObject) : jsonOrObject;
  } catch {
    throw new ApiError("Invalid JSON format", 422);
  }

  const imported: string[] = [];
  const errors: string[] = [];

  for (const [category, patch] of Object.entries(data.config)) {
    if (!isConfigCategory(category)) {
      errors.push(`Unknown category: ${category}`);
      continue;
    }

    try {
      if (!options?.dryRun) {
        await updatePlatformConfig(category as ConfigCategory, patch, ownerId, {
          reason: `Imported ${category} configuration`,
        });
      }
      imported.push(category);
    } catch (e) {
      errors.push(`${category}: ${e instanceof Error ? e.message : "Import failed"}`);
    }
  }

  return { imported, errors };
}

/**
 * Get all platform configuration (for diagnostics).
 */
export async function getAllPlatformConfig() {
  const result: Record<string, Record<string, unknown>> = {};
  for (const category of Object.keys(CONFIG_SPECS) as ConfigCategory[]) {
    result[category] = await getPlatformConfig(category);
  }
  return result;
}

/**
 * Get configuration schema for UI generation.
 */
export function getConfigSchema(category: ConfigCategory) {
  if (!isConfigCategory(category)) return null;
  return CONFIG_SPECS[category].map(f => ({
    key: f.key,
    kind: f.kind,
    default: f.default,
    options: f.options,
    min: f.min,
    max: f.max,
  }));
}

/**
 * List all available configuration categories.
 */
export function listConfigCategories() {
  return Object.keys(CONFIG_SPECS) as ConfigCategory[];
}

/**
 * Warm the configuration cache (call on startup).
 */
export async function warmConfigCache() {
  for (const category of Object.keys(CONFIG_SPECS) as ConfigCategory[]) {
    await getPlatformConfig(category);
  }
}

/**
 * Alias for importPlatformConfig to match import expectations.
 */
export const importConfig = importPlatformConfig;

/**
 * Alias for invalidateCache to match import expectations.
 */
export const clearConfigCache = invalidateCache;

/**
 * Alias for listConfigVersions to match import expectations.
 */
export const getConfigHistory = listConfigVersions;

/**
 * Alias for rollbackConfigVersion to match import expectations.
 */
export const rollbackConfig = rollbackConfigVersion;