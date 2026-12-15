import { mkdirSync, readFileSync, statSync, writeFileSync, existsSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { prisma, prismaBatch } from "./db";
import { ApiError } from "./http";

const BACKUP_DIR = join(process.cwd(), ".data", "backups");
const BACKUP_FORMAT = "getvnt-platform-backup";
const BACKUP_VERSION = 1;

interface BackupPayload {
  format: string;
  version: number;
  createdAt: string;
  platformSettings: unknown | null;
  platformConfig: unknown[];
  plans: unknown[];
  announcements: unknown[];
  deployments: unknown[];
  aiProviders: unknown[];
  webhooks: unknown[];
  tenantCounts: Record<string, number>;
}

function ensureDir() {
  mkdirSync(BACKUP_DIR, { recursive: true });
}

export function backupPath(fileName: string): string {
  if (!/^[a-zA-Z0-9._-]+\.json$/.test(fileName)) throw new ApiError("Invalid backup file name", 422);
  return join(BACKUP_DIR, fileName);
}

/**
 * Writes a real, downloadable logical backup of platform configuration.
 * Tenant CRM records (leads/contacts/conversations) are deliberately NOT
 * exported — only aggregate counts — to avoid leaking tenant private data.
 */
export async function createBackup(createdById: string, type: "manual" | "scheduled" = "manual") {
  ensureDir();
  const startedAt = new Date();
  const job = await prisma.backupJob.create({
    data: { type, scope: "platform", status: "running", startedAt, createdById },
  });

  try {
    const [platformSettings, platformConfig, plans, announcements, deployments, aiProviders, webhooks, tenants, users, leads, contacts] =
      await Promise.all([
        prisma.platformSettings.findUnique({ where: { id: "singleton" } }),
        prisma.platformConfig.findMany(),
        prisma.plan.findMany(),
        prisma.announcement.findMany(),
        prisma.enterpriseDeployment.findMany(),
        prisma.aiProvider.findMany(),
        prisma.platformWebhook.findMany(),
        prisma.tenant.count(),
        prisma.user.count(),
        prisma.lead.count(),
        prisma.contact.count(),
      ]);

    const payload: BackupPayload = {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      createdAt: startedAt.toISOString(),
      platformSettings,
      platformConfig,
      plans,
      announcements,
      deployments,
      aiProviders,
      webhooks,
      tenantCounts: { tenants, users, leads, contacts },
    };
    const fileName = `getvnt-platform-${startedAt.toISOString().replace(/[:.]/g, "-")}.json`;
    const json = JSON.stringify(payload, null, 2);
    writeFileSync(backupPath(fileName), json, "utf8");
    const sizeBytes = statSync(backupPath(fileName)).size;

    return prisma.backupJob.update({
      where: { id: job.id },
      data: {
        status: "completed",
        fileName,
        sizeBytes,
        completedAt: new Date(),
        recordCounts: {
          settings: platformSettings ? 1 : 0,
          config: platformConfig.length,
          plans: plans.length,
          announcements: announcements.length,
          deployments: deployments.length,
          aiProviders: aiProviders.length,
          webhooks: webhooks.length,
          tenants,
        },
      },
    });
  } catch (err) {
    return prisma.backupJob.update({
      where: { id: job.id },
      data: { status: "failed", completedAt: new Date(), error: err instanceof Error ? err.message.slice(0, 500) : "Backup failed" },
    });
  }
}

export function readBackup(fileName: string): BackupPayload {
  const path = backupPath(fileName);
  if (!existsSync(path)) throw new ApiError("Backup file not found", 404);
  let parsed: BackupPayload;
  try {
    parsed = JSON.parse(readFileSync(path, "utf8")) as BackupPayload;
  } catch {
    throw new ApiError("Backup file is not valid JSON", 422);
  }
  if (parsed.format !== BACKUP_FORMAT || parsed.version !== BACKUP_VERSION) {
    throw new ApiError("Unrecognised backup format", 422);
  }
  return parsed;
}

export async function inspectBackup(fileName: string) {
  const payload = readBackup(fileName);
  return {
    fileName,
    createdAt: payload.createdAt,
    counts: {
      settings: payload.platformSettings ? 1 : 0,
      config: payload.platformConfig.length,
      plans: payload.plans.length,
      announcements: payload.announcements.length,
      deployments: payload.deployments.length,
      aiProviders: payload.aiProviders.length,
      webhooks: payload.webhooks.length,
    },
  };
}

/**
 * Restores the platform-configuration subset of a backup (settings, config,
 * plans, announcements, deployments, AI providers, webhooks) in one atomic
 * batch. Tenant CRM data and identities are never restored from a backup.
 */
export async function restoreBackup(fileName: string, confirmation: string) {
  if (confirmation !== "RESTORE") throw new ApiError('Type "RESTORE" to confirm', 422);
  const payload = readBackup(fileName);

  const ops: unknown[] = [];
  if (payload.platformSettings) {
    const settings = payload.platformSettings as Record<string, unknown> & { id?: string };
    const { id: _ignored, ...data } = settings;
    ops.push(
      prismaBatch.platformSettings.upsert({
        where: { id: "singleton" },
        create: { id: "singleton", ...(data as object) },
        update: data as object,
      }),
    );
  }
  for (const row of payload.platformConfig as Array<Record<string, unknown>>) {
    const category = String(row.category);
    const key = String(row.key);
    ops.push(
      prismaBatch.platformConfig.upsert({
        where: { category_key: { category, key } },
        create: { category, key, value: row.value as never, isSecret: Boolean(row.isSecret) },
        update: { value: row.value as never, isSecret: Boolean(row.isSecret) },
      }),
    );
  }
  for (const row of payload.plans as Array<Record<string, unknown>>) {
    const key = String(row.key);
    const data = { ...row } as Record<string, unknown>;
    delete data.id;
    ops.push(
      prismaBatch.plan.upsert({
        where: { key },
        create: { key, name: String(row.name ?? key), ...(data as object) },
        update: data as object,
      }),
    );
  }
  for (const row of payload.announcements as Array<Record<string, unknown>>) {
    const id = String(row.id);
    ops.push(prismaBatch.announcement.upsert({ where: { id }, create: row as never, update: row as never }));
  }
  for (const row of payload.deployments as Array<Record<string, unknown>>) {
    const id = String(row.id);
    ops.push(prismaBatch.enterpriseDeployment.upsert({ where: { id }, create: row as never, update: row as never }));
  }
  for (const row of payload.aiProviders as Array<Record<string, unknown>>) {
    const id = String(row.id);
    ops.push(prismaBatch.aiProvider.upsert({ where: { id }, create: row as never, update: row as never }));
  }
  for (const row of payload.webhooks as Array<Record<string, unknown>>) {
    const id = String(row.id);
    ops.push(prismaBatch.platformWebhook.upsert({ where: { id }, create: row as never, update: row as never }));
  }

  if (ops.length > 0) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await prismaBatch.$transaction(ops as any);
  }
  return { restored: ops.length, fileName };
}

export async function deleteBackup(fileName: string) {
  const path = backupPath(fileName);
  if (existsSync(path)) unlinkSync(path);
  await prisma.backupJob.deleteMany({ where: { fileName } });
  return { deleted: true };
}

export async function listBackups() {
  const jobs = await prisma.backupJob.findMany({ orderBy: { startedAt: "desc" }, take: 50 });
  return jobs.map((job) => ({
    ...job,
    fileExists: job.fileName ? existsSync(backupPath(job.fileName)) : false,
  }));
}
