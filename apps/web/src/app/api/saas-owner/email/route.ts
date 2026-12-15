import { prisma } from "@/lib/db";
import { json } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { getPlatformConfigMasked } from "@/lib/owner-config";
import { emailProviderConfigured } from "@/lib/platform-email";

export const GET = withOwner("email:read", async () => {
  const [email, notifications, logs, recentFailed] = await Promise.all([
    getPlatformConfigMasked("email"),
    getPlatformConfigMasked("notifications"),
    prisma.emailLog.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.emailLog.count({ where: { status: "failed", createdAt: { gte: new Date(Date.now() - 7 * 86400_000) } } }),
  ]);
  const configured = emailProviderConfigured({
    provider: String(email.config.provider ?? "none"),
    host: String(email.config.host ?? ""),
    fromEmail: String(email.config.fromEmail ?? ""),
    pass: "",
  });
  return json({ email, notifications, logs, configured, recentFailed });
});

export const dynamic = "force-dynamic";
