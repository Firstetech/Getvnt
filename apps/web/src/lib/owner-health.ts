import { statfsSync } from "node:fs";
import { prisma } from "./db";
import { getPlatformConfig } from "./owner-config";

export interface ServiceHealth {
  key: string;
  name: string;
  status: "ok" | "degraded" | "down" | "not_configured" | "configured";
  latencyMs?: number;
  detail: string;
}

/**
 * Runs real checks against infrastructure that is actually reachable from this
 * process. Services that need credentials we do not have are reported as
 * `not_configured` — never as "healthy".
 */
export async function runHealthChecks() {
  const services: ServiceHealth[] = [];
  const startedAt = Date.now();

  // Database — real round trip.
  let dbStatus: ServiceHealth["status"] = "ok";
  let dbDetail = "Query succeeded";
  const dbStart = performance.now();
  try {
    await prisma.$queryRawUnsafe("SELECT 1");
  } catch (err) {
    dbStatus = "down";
    dbDetail = err instanceof Error ? err.message : "Query failed";
  }
  services.push({
    key: "database",
    name: "Database",
    status: dbStatus,
    latencyMs: Math.round(performance.now() - dbStart),
    detail: dbDetail,
  });

  // Application process.
  const mem = process.memoryUsage();
  services.push({
    key: "application",
    name: "Application",
    status: "ok",
    latencyMs: 0,
    detail: `Node ${process.version} · heap ${(mem.heapUsed / 1024 / 1024).toFixed(0)} MB`,
  });

  // Disk where the database lives.
  try {
    const stats = statfsSync(process.cwd());
    const freeGb = (stats.bavail * stats.bsize) / 1024 / 1024 / 1024;
    services.push({
      key: "storage",
      name: "Storage",
      status: freeGb < 1 ? "degraded" : "ok",
      detail: `${freeGb.toFixed(1)} GB free`,
    });
  } catch {
    services.push({ key: "storage", name: "Storage", status: "degraded", detail: "Disk usage unavailable" });
  }

  // Automation worker health: failures in the last 24h.
  try {
    const since = new Date(Date.now() - 86400_000);
    const [failed, completed] = await Promise.all([
      prisma.automationRun.count({ where: { status: "failed", createdAt: { gte: since } } }),
      prisma.automationRun.count({ where: { status: "completed", createdAt: { gte: since } } }),
    ]);
    services.push({
      key: "automations",
      name: "Automation engine",
      status: failed > 0 ? "degraded" : "ok",
      detail: `${completed} completed · ${failed} failed (24h)`,
    });
  } catch {
    services.push({ key: "automations", name: "Automation engine", status: "degraded", detail: "Unable to read run history" });
  }

  // Configuration-only services: report what is configured, not fake liveness.
  const [email, billing, aiProviders] = await Promise.all([
    getPlatformConfig("email"),
    getPlatformConfig("billing"),
    prisma.aiProvider.count({ where: { isActive: true } }),
  ]);

  const emailConfigured = email.provider === "smtp" && Boolean(email.host);
  services.push({
    key: "email",
    name: "Email delivery",
    status: emailConfigured ? "configured" : "not_configured",
    detail: emailConfigured ? `SMTP ${String(email.host)}` : "No SMTP provider configured",
  });

  services.push({
    key: "billing",
    name: "Billing provider",
    status: billing.provider !== "none" ? "configured" : "not_configured",
    detail: billing.provider !== "none" ? `Provider: ${String(billing.provider)}` : "No billing provider configured",
  });

  services.push({
    key: "ai",
    name: "AI providers",
    status: aiProviders > 0 ? "configured" : "not_configured",
    detail: aiProviders > 0 ? `${aiProviders} active provider(s)` : "No AI provider configured",
  });

  const checkedAt = new Date();
  // Persist a compact history. Pruning keeps the table bounded.
  await prisma.healthSnapshot.createMany({
    data: services.map((s) => ({
      service: s.key,
      status: s.status,
      latencyMs: s.latencyMs ?? null,
      detail: s.detail,
      checkedAt,
    })),
  });
  await prisma.healthSnapshot.deleteMany({ where: { checkedAt: { lt: new Date(Date.now() - 7 * 86400_000) } } });

  return {
    checkedAt,
    durationMs: Date.now() - startedAt,
    services,
    uptimeSeconds: Math.round(process.uptime()),
    version: process.env.npm_package_version ?? "0.1.0",
    environment: process.env.NODE_ENV ?? "development",
  };
}

export async function getHealthHistory(limit = 60) {
  const rows = await prisma.healthSnapshot.findMany({ orderBy: { checkedAt: "desc" }, take: limit });
  return rows;
}
