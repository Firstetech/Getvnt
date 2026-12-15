/**
 * Development database server.
 *
 * This environment has no native PostgreSQL or Docker daemon available, so the
 * app runs against PGlite (real PostgreSQL compiled to WASM) exposed over the
 * standard PostgreSQL wire protocol. Prisma connects to it exactly as it would
 * to a normal server — same schema, same migrations, same SQL.
 *
 * In production set DATABASE_URL to a real PostgreSQL instance and this script
 * is not used at all.
 */
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";

const require = createRequire(import.meta.url);
const { PGlite } = require("@electric-sql/pglite");
const { PGLiteSocketServer } = require("@electric-sql/pglite-socket");

const dataDir = process.env.PGLITE_DIR || path.join(process.cwd(), ".data", "pglite");
const port = Number(process.env.PG_PORT || 5432);
const host = process.env.PG_HOST || "127.0.0.1";

fs.mkdirSync(dataDir, { recursive: true });

const db = await PGlite.create({ dataDir });
const server = new PGLiteSocketServer({ db, port, host });
await server.start();

console.log(`[pg] PGlite listening on postgresql://postgres:postgres@${host}:${port}/postgres`);
console.log(`[pg] data directory: ${dataDir}`);

const shutdown = async () => {
  try {
    await server.stop();
    await db.close();
  } finally {
    process.exit(0);
  }
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
