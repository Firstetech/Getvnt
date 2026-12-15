import { createHmac, timingSafeEqual } from "node:crypto";

/** Verifies Meta's `X-Hub-Signature-256` header (sha256 HMAC of the raw body). */
export function verifyMetaSignature(raw: string, header: string | null, appSecret: string): boolean {
  if (!header || !appSecret) return false;
  const [scheme, signature] = header.split("=");
  if (scheme !== "sha256" || !signature) return false;
  const expected = createHmac("sha256", appSecret).update(raw).digest("hex");
  try {
    const a = Buffer.from(expected, "hex");
    const b = Buffer.from(signature, "hex");
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
