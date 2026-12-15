import nodemailer from "nodemailer";
import { prisma } from "./db";
import { ApiError } from "./http";
import { getEmailConfig } from "./owner-config";

export interface PlatformEmailInput {
  to: string;
  subject: string;
  text?: string;
  html?: string;
  template?: string;
  tenantId?: string | null;
}

export function emailProviderConfigured(config: { provider: string; host: string; fromEmail: string; pass: string }) {
  return config.provider === "smtp" && Boolean(config.host) && Boolean(config.fromEmail);
}

/**
 * Sends a real email through the configured platform SMTP server.
 * Every attempt (sent, failed or skipped) is written to EmailLog.
 */
export async function sendPlatformEmail(input: PlatformEmailInput): Promise<{ status: "sent"; messageId: string }> {
  const config = await getEmailConfig();
  if (!emailProviderConfigured(config)) {
    await prisma.emailLog.create({
      data: {
        tenantId: input.tenantId ?? null,
        to: input.to,
        subject: input.subject,
        template: input.template ?? null,
        status: "skipped",
        provider: config.provider,
        error: "Email provider is not configured",
      },
    });
    throw new ApiError("Email provider is not configured. Add SMTP credentials first.", 400);
  }

  const transport = nodemailer.createTransport({
    host: config.host,
    port: Number(config.port),
    secure: Boolean(config.secure),
    ...(config.user ? { auth: { user: config.user, pass: config.pass } } : {}),
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  try {
    const result = await transport.sendMail({
      from: config.fromName ? `"${config.fromName}" <${config.fromEmail}>` : config.fromEmail,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
      ...(config.replyTo ? { replyTo: config.replyTo } : {}),
    });
    await prisma.emailLog.create({
      data: {
        tenantId: input.tenantId ?? null,
        to: input.to,
        subject: input.subject,
        template: input.template ?? null,
        status: "sent",
        provider: "smtp",
      },
    });
    return { status: "sent", messageId: result.messageId };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await prisma.emailLog.create({
      data: {
        tenantId: input.tenantId ?? null,
        to: input.to,
        subject: input.subject,
        template: input.template ?? null,
        status: "failed",
        provider: "smtp",
        error: message.slice(0, 500),
      },
    });
    throw new ApiError(`SMTP delivery failed: ${message}`, 502);
  }
}

/** Best-effort operational notification. Never breaks the caller. */
export async function notifyOperators(subject: string, text: string): Promise<void> {
  try {
    const config = await prisma.platformConfig.findMany({ where: { category: "notifications" } });
    const ops = config.find((c) => c.key === "opsEmail")?.value;
    const to = typeof ops === "string" ? ops : "";
    if (!to) return;
    await sendPlatformEmail({ to, subject, text, template: "ops-notification" });
  } catch {
    // Notification failure must not fail the business operation.
  }
}
