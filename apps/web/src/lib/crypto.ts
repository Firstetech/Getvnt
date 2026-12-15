import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

const AUTH_SECRET = () => process.env.AUTH_SECRET || "dev-only-auth-secret-change-me";
const ENCRYPTION_KEY = () => process.env.ENCRYPTION_KEY || AUTH_SECRET();

/* ------------------------------- Passwords ------------------------------- */

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  try {
    const [scheme, salt, hash] = stored.split("$");
    if (scheme !== "scrypt" || !salt || !hash) return false;
    const derived = (await scryptAsync(password, salt, 64)) as Buffer;
    const expected = Buffer.from(hash, "hex");
    if (expected.length !== derived.length) return false;
    return timingSafeEqual(expected, derived);
  } catch {
    return false;
  }
}

/* ------------------------------- Encryption ------------------------------ */

function key(): Buffer {
  return createHash("sha256").update(ENCRYPTION_KEY()).digest();
}

/** AES-256-GCM. Used for provider credentials at rest. */
export function encryptJson(value: unknown): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const plaintext = Buffer.from(JSON.stringify(value ?? {}), "utf8");
  const enc = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString("base64url")}.${tag.toString("base64url")}.${enc.toString("base64url")}`;
}

export function decryptJson<T = Record<string, unknown>>(payload: string | null | undefined): T {
  if (!payload) return {} as T;
  const parts = payload.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") {
    // Legacy / plaintext JSON (never written by current code, tolerated for imports)
    try {
      return JSON.parse(payload) as T;
    } catch {
      return {} as T;
    }
  }
  try {
    const [, iv, tag, enc] = parts;
    const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64url"));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    const dec = Buffer.concat([decipher.update(Buffer.from(enc, "base64url")), decipher.final()]);
    return JSON.parse(dec.toString("utf8")) as T;
  } catch {
    return {} as T;
  }
}

/* -------------------------------- Secrets -------------------------------- */

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("hex");
}

export function hmacHex(secret: string, payload: string, algorithm: "sha256" | "sha512" = "sha256"): string {
  return createHmac(algorithm, secret).update(payload).digest("hex");
}

export function safeEqualHex(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a, "hex");
    const bb = Buffer.from(b, "hex");
    if (ba.length === 0 || ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}

/** Redacts credential-looking keys before anything is logged or returned. */
export function redactSecrets<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const secretKeys = /pass|secret|token|key|authorization|credential|apikey/i;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (secretKeys.test(k) && v) out[k] = "••••••";
    else if (v && typeof v === "object" && !Array.isArray(v)) out[k] = redactSecrets(v as Record<string, unknown>);
    else out[k] = v;
  }
  return out;
}
