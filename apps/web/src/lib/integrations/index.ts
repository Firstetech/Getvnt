import nodemailer from "nodemailer";
import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/db";
import { decryptJson, encryptJson, hmacHex, redactSecrets } from "@/lib/crypto";
import { ApiError } from "@/lib/http";

export type ProviderKey =
  | "smtp"
  | "whatsapp"
  | "meta_instagram"
  | "meta_facebook"
  | "website"
  | "public_api"
  | "webhook"
  | "stripe"
  | "paystack";

export interface ProviderField {
  key: string;
  label: string;
  type: "text" | "password" | "number" | "url" | "email";
  required?: boolean;
  placeholder?: string;
}

export const PROVIDERS: Record<ProviderKey, { name: string; description: string; fields: ProviderField[]; channel?: "email" | "whatsapp" | "instagram" | "facebook" | "website" }> = {
  smtp: {
    name: "SMTP Email",
    description: "Send transactional email and follow-ups from your own mail server.",
    channel: "email",
    fields: [
      { key: "host", label: "SMTP host", type: "text", required: true, placeholder: "smtp.example.com" },
      { key: "port", label: "Port", type: "number", required: true, placeholder: "587" },
      { key: "secure", label: "Use TLS (true/false)", type: "text", placeholder: "false" },
      { key: "user", label: "Username", type: "text", required: true },
      { key: "pass", label: "Password", type: "password", required: true },
      { key: "fromEmail", label: "From email", type: "email", required: true },
      { key: "fromName", label: "From name", type: "text" },
    ],
  },
  whatsapp: {
    name: "WhatsApp Cloud API",
    description: "Two-way WhatsApp messaging through Meta's Cloud API.",
    channel: "whatsapp",
    fields: [
      { key: "phoneNumberId", label: "Phone number ID", type: "text", required: true },
      { key: "accessToken", label: "Access token", type: "password", required: true },
      { key: "verifyToken", label: "Webhook verify token", type: "password" },
      { key: "businessAccountId", label: "Business account ID", type: "text" },
    ],
  },
  meta_instagram: {
    name: "Instagram Messaging",
    description: "Instagram direct messages via the Meta Graph API.",
    channel: "instagram",
    fields: [
      { key: "pageId", label: "Instagram account ID", type: "text", required: true },
      { key: "accessToken", label: "Page access token", type: "password", required: true },
      { key: "appSecret", label: "App secret", type: "password" },
    ],
  },
  meta_facebook: {
    name: "Facebook Messenger",
    description: "Facebook Page messages via the Meta Graph API.",
    channel: "facebook",
    fields: [
      { key: "pageId", label: "Page ID", type: "text", required: true },
      { key: "accessToken", label: "Page access token", type: "password", required: true },
      { key: "appSecret", label: "App secret", type: "password" },
    ],
  },
  website: {
    name: "Website Chat & Forms",
    description: "Capture leads from the embedded website chat widget and forms.",
    channel: "website",
    fields: [
      { key: "allowedOrigins", label: "Allowed origins (comma separated)", type: "text", placeholder: "https://example.com" },
      { key: "apiKey", label: "Widget API key", type: "password" },
    ],
  },
  public_api: {
    name: "Public API",
    description: "Server-to-server lead capture and CRM access with an API key.",
    fields: [{ key: "apiKey", label: "API key", type: "password" }],
  },
  webhook: {
    name: "Outbound Webhooks",
    description: "Send signed events to your own endpoints.",
    fields: [{ key: "secret", label: "Signing secret", type: "password" }],
  },
  stripe: {
    name: "Stripe Billing",
    description: "Subscription billing and payment webhooks via Stripe.",
    fields: [
      { key: "secretKey", label: "Secret key", type: "password" },
      { key: "publishableKey", label: "Publishable key", type: "text" },
      { key: "webhookSecret", label: "Webhook signing secret", type: "password" },
    ],
  },
  paystack: {
    name: "Paystack Billing",
    description: "Subscription billing and payment webhooks via Paystack.",
    fields: [
      { key: "secretKey", label: "Secret key", type: "password" },
      { key: "publicKey", label: "Public key", type: "text" },
    ],
  },
};

export async function listIntegrations(tenantId: string) {
  const rows = await prisma.integration.findMany({ where: { tenantId }, orderBy: { provider: "asc" } });
  const byProvider = new Map(rows.map((r) => [r.provider, r]));
  return Object.entries(PROVIDERS).map(([key, def]) => {
    const row = byProvider.get(key);
    const config = row ? decryptJson<Record<string, unknown>>(row.config) : {};
    return {
      provider: key,
      name: def.name,
      description: def.description,
      fields: def.fields,
      channel: def.channel ?? null,
      status: row?.status ?? "disconnected",
      isActive: row?.isActive ?? false,
      lastError: row?.lastError ?? null,
      lastSyncAt: row?.lastSyncAt ?? null,
      lastTestedAt: row?.lastTestedAt ?? null,
      // Never return secrets. Only signal whether each field is populated.
      configured: Object.fromEntries(
        def.fields.map((f) => [f.key, config[f.key] !== undefined && config[f.key] !== "" && config[f.key] !== null]),
      ),
      publicConfig: Object.fromEntries(
        def.fields.filter((f) => f.type !== "password").map((f) => [f.key, config[f.key] ?? null]),
      ),
    };
  });
}

export async function getDecryptedIntegration(tenantId: string, provider: ProviderKey): Promise<Record<string, unknown> | null> {
  const row = await prisma.integration.findUnique({ where: { tenantId_provider: { tenantId, provider } } });
  if (!row) return null;
  const config = decryptJson<Record<string, unknown>>(row.config);
  if (!config || Object.keys(config).length === 0) return null;
  return config;
}

/**
 * Finds the tenant that owns a given credential value (API key, phone number
 * id, page id). Credentials are encrypted at rest, so the comparison happens
 * after decryption and always in constant time for secrets.
 */
export async function findIntegrationByCredential(
  providers: ProviderKey[],
  field: string,
  value: string,
): Promise<{ tenantId: string; config: Record<string, unknown>; integrationId: string } | null> {
  const rows = await prisma.integration.findMany({ where: { provider: { in: providers }, isActive: true } });
  const crypto = await import("node:crypto");
  for (const row of rows) {
    const config = decryptJson<Record<string, unknown>>(row.config);
    const candidate = config[field];
    if (typeof candidate !== "string" || !candidate) continue;
    const a = Buffer.from(candidate);
    const b = Buffer.from(value);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return { tenantId: row.tenantId, config, integrationId: row.id };
    }
  }
  return null;
}

export async function saveIntegration(tenantId: string, provider: ProviderKey, config: Record<string, unknown>) {
  const def = PROVIDERS[provider];
  if (!def) throw new ApiError("Unknown integration provider", 404);
  const existing = await prisma.integration.findUnique({ where: { tenantId_provider: { tenantId, provider } } });
  const previous = existing ? decryptJson<Record<string, unknown>>(existing.config) : {};
  // Blank secret fields preserve the stored value (standard credential UX).
  const merged: Record<string, unknown> = { ...previous };
  for (const field of def.fields) {
    const value = config[field.key];
    if (value === undefined) continue;
    if (value === "" && field.type === "password") continue;
    merged[field.key] = field.type === "number" ? Number(value) : value;
  }
  const missing = def.fields.filter((f) => f.required && (merged[f.key] === undefined || merged[f.key] === ""));
  if (missing.length) throw new ApiError(`Missing required fields: ${missing.map((m) => m.label).join(", ")}`, 422);

  const row = await prisma.integration.upsert({
    where: { tenantId_provider: { tenantId, provider } },
    create: {
      tenantId,
      provider,
      name: def.name,
      config: encryptJson(merged),
      status: "connected",
      isActive: true,
      lastTestedAt: new Date(),
    },
    update: { config: encryptJson(merged), status: "connected", isActive: true, lastTestedAt: new Date(), lastError: null },
  });
  return { provider, status: row.status, configured: true, config: redactSecrets(merged) };
}

export async function disconnectIntegration(tenantId: string, provider: string) {
  await prisma.integration.updateMany({ where: { tenantId, provider }, data: { status: "disconnected", isActive: false } });
}

export async function markIntegrationError(tenantId: string, provider: string, error: string) {
  await prisma.integration.updateMany({ where: { tenantId, provider }, data: { status: "error", lastError: error.slice(0, 500) } });
}

/* -------------------------------------------------------------------------- */
/* Connection tests — real provider calls only.                               */
/* -------------------------------------------------------------------------- */

export async function testIntegration(tenantId: string, provider: ProviderKey): Promise<{ ok: boolean; message: string }> {
  const config = await getDecryptedIntegration(tenantId, provider);
  if (!config) return { ok: false, message: "Integration is not configured." };

  try {
    if (provider === "smtp") {
      const transporter = nodemailer.createTransport({
        host: String(config.host),
        port: Number(config.port || 587),
        secure: String(config.secure) === "true",
        auth: { user: String(config.user), pass: String(config.pass) },
        connectionTimeout: 8000,
      });
      await transporter.verify();
      await prisma.integration.updateMany({ where: { tenantId, provider }, data: { status: "connected", lastError: null, lastTestedAt: new Date() } });
      return { ok: true, message: "SMTP connection verified." };
    }
    if (provider === "whatsapp") {
      const res = await fetch(
        `https://graph.facebook.com/v20.0/${encodeURIComponent(String(config.phoneNumberId))}?fields=display_phone_number,verified_name`,
        { headers: { Authorization: `Bearer ${config.accessToken}` } },
      );
      if (!res.ok) throw new Error(`Meta API returned ${res.status}`);
      const data = (await res.json()) as { verified_name?: string; display_phone_number?: string };
      await prisma.integration.updateMany({ where: { tenantId, provider }, data: { status: "connected", lastError: null, lastTestedAt: new Date() } });
      return { ok: true, message: `WhatsApp number verified: ${data.display_phone_number ?? data.verified_name ?? "ok"}` };
    }
    if (provider === "meta_instagram" || provider === "meta_facebook") {
      const res = await fetch(`https://graph.facebook.com/v20.0/${encodeURIComponent(String(config.pageId))}?fields=name`, {
        headers: { Authorization: `Bearer ${config.accessToken}` },
      });
      if (!res.ok) throw new Error(`Meta API returned ${res.status}`);
      const data = (await res.json()) as { name?: string };
      await prisma.integration.updateMany({ where: { tenantId, provider }, data: { status: "connected", lastError: null, lastTestedAt: new Date() } });
      return { ok: true, message: `Meta page verified: ${data.name ?? config.pageId}` };
    }
    if (provider === "stripe") {
      const res = await fetch("https://api.stripe.com/v1/balance", { headers: { Authorization: `Bearer ${config.secretKey}` } });
      if (!res.ok) throw new Error(`Stripe returned ${res.status}`);
      await prisma.integration.updateMany({ where: { tenantId, provider }, data: { status: "connected", lastError: null, lastTestedAt: new Date() } });
      return { ok: true, message: "Stripe credentials verified." };
    }
    if (provider === "paystack") {
      const res = await fetch("https://api.paystack.co/balance", { headers: { Authorization: `Bearer ${config.secretKey}` } });
      if (!res.ok) throw new Error(`Paystack returned ${res.status}`);
      await prisma.integration.updateMany({ where: { tenantId, provider }, data: { status: "connected", lastError: null, lastTestedAt: new Date() } });
      return { ok: true, message: "Paystack credentials verified." };
    }
    await prisma.integration.updateMany({ where: { tenantId, provider }, data: { status: "connected", lastTestedAt: new Date() } });
    return { ok: true, message: "Configuration saved. This provider has no remote verification endpoint." };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Connection test failed";
    await markIntegrationError(tenantId, provider, message);
    return { ok: false, message };
  }
}

/* -------------------------------------------------------------------------- */
/* Outbound adapters                                                          */
/* -------------------------------------------------------------------------- */

export interface SendResult {
  status: "sent" | "queued" | "not_sent";
  providerId?: string;
  reason?: string;
}

export async function sendEmail(
  tenantId: string,
  msg: { to: string; subject: string; text: string; html?: string },
): Promise<SendResult> {
  const config = await getDecryptedIntegration(tenantId, "smtp");
  const host = config?.host || process.env.SMTP_HOST;
  if (!config && !host) {
    return { status: "not_sent", reason: "SMTP is not configured. Add it under Settings → Integrations." };
  }
  const cfg = config ?? {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    fromEmail: process.env.SMTP_FROM,
  };
  try {
    const transporter = nodemailer.createTransport({
      host: String(cfg.host),
      port: Number(cfg.port || 587),
      secure: String(cfg.secure) === "true",
      auth: cfg.user ? { user: String(cfg.user), pass: String(cfg.pass) } : undefined,
      connectionTimeout: 10000,
    });
    const info = await transporter.sendMail({
      from: cfg.fromName ? `"${cfg.fromName}" <${cfg.fromEmail}>` : String(cfg.fromEmail ?? process.env.SMTP_FROM),
      to: msg.to,
      subject: msg.subject,
      text: msg.text,
      html: msg.html,
    });
    return { status: "sent", providerId: info.messageId };
  } catch (err) {
    return { status: "not_sent", reason: err instanceof Error ? err.message : "SMTP send failed" };
  }
}

export async function sendWhatsApp(tenantId: string, to: string, text: string): Promise<SendResult> {
  const config = await getDecryptedIntegration(tenantId, "whatsapp");
  if (!config?.accessToken || !config?.phoneNumberId) {
    return { status: "not_sent", reason: "WhatsApp Cloud API is not configured." };
  }
  const res = await fetch(`https://graph.facebook.com/v20.0/${config.phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body: text } }),
  });
  if (!res.ok) return { status: "not_sent", reason: `WhatsApp API returned ${res.status}` };
  const data = (await res.json()) as { messages?: { id: string }[] };
  return { status: "sent", providerId: data.messages?.[0]?.id };
}

export async function sendSocialMessage(
  tenantId: string,
  provider: "meta_instagram" | "meta_facebook",
  recipientId: string,
  text: string,
): Promise<SendResult> {
  const config = await getDecryptedIntegration(tenantId, provider);
  if (!config?.accessToken || !config?.pageId) {
    return { status: "not_sent", reason: `${PROVIDERS[provider].name} is not configured.` };
  }
  const res = await fetch(`https://graph.facebook.com/v20.0/${config.pageId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ recipient: { id: recipientId }, message: { text } }),
  });
  if (!res.ok) return { status: "not_sent", reason: `${PROVIDERS[provider].name} returned ${res.status}` };
  const data = (await res.json()) as { message_id?: string };
  return { status: "sent", providerId: data.message_id };
}

export async function sendOnChannel(
  tenantId: string,
  channel: "email" | "whatsapp" | "instagram" | "facebook" | "website" | "sms" | "phone",
  to: string,
  subject: string | null,
  text: string,
): Promise<SendResult> {
  switch (channel) {
    case "email":
      return sendEmail(tenantId, { to, subject: subject ?? "Message from your account team", text });
    case "whatsapp":
      return sendWhatsApp(tenantId, to, text);
    case "instagram":
    case "facebook":
      return sendSocialMessage(tenantId, channel === "instagram" ? "meta_instagram" : "meta_facebook", to, text);
    default:
      // Website chat is stored in the CRM; it has no external transport.
      return { status: "sent", reason: "internal" };
  }
}

/* -------------------------------------------------------------------------- */
/* Webhooks                                                                   */
/* -------------------------------------------------------------------------- */

export async function dispatchTenantWebhook(tenantId: string, event: string, payload: unknown) {
  const endpoints = await prisma.webhookEndpoint.findMany({ where: { tenantId, isActive: true } });
  for (const endpoint of endpoints) {
    if (endpoint.events.length && !endpoint.events.includes(event)) continue;
    const body = JSON.stringify({ event, data: payload, timestamp: Date.now() });
    const signature = hmacHex(endpoint.secret, body);
    try {
      const res = await fetch(endpoint.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Getvnt-Signature": signature, "X-Getvnt-Event": event },
        body,
      });
      await prisma.webhookEndpoint.update({
        where: { id: endpoint.id },
        data: res.ok ? { lastDeliveryAt: new Date(), lastError: null } : { lastError: `HTTP ${res.status}` },
      });
    } catch (err) {
      await prisma.webhookEndpoint.update({
        where: { id: endpoint.id },
        data: { lastError: err instanceof Error ? err.message : "delivery failed" },
      });
    }
  }
}

export function verifyStripeSignature(raw: string, signatureHeader: string | null, secret: string): boolean {
  if (!signatureHeader) return false;
  const parts = signatureHeader.split(",").reduce<Record<string, string>>((acc, part) => {
    const [k, v] = part.split("=");
    if (k && v) acc[k] = v;
    return acc;
  }, {});
  if (!parts.t || !parts.v1) return false;
  const expected = hmacHex(secret, `${parts.t}.${raw}`);
  try {
    const a = Buffer.from(expected, "hex");
    const b = Buffer.from(parts.v1, "hex");
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function verifyPaystackSignature(raw: string, signature: string | null, secret: string): boolean {
  if (!signature) return false;
  const expected = hmacHex(secret, raw, "sha512");
  try {
    const a = Buffer.from(expected, "hex");
    const b = Buffer.from(signature, "hex");
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
