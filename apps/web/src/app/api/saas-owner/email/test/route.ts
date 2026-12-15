import { json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { sendPlatformEmail } from "@/lib/platform-email";
import { audit } from "@/lib/audit";
import { email as emailField } from "@/lib/validation";

export const POST = withOwner("email:write", async ({ owner, request }) => {
  const body = await readJson<Record<string, unknown>>(request).catch(() => ({} as Record<string, unknown>));
  const to = body.to ? emailField(body.to, "to") : owner.email;
  const result = await sendPlatformEmail({
    to,
    subject: "GETVNT platform email test",
    text: "This is a real delivery test from the GETVNT platform control centre.",
    template: "platform-test",
  });
  await audit({ actorType: "owner", actorId: owner.id, action: "platform.email_test_sent", entityType: "platform_email", metadata: { to } });
  return json({ ok: true, to, messageId: result.messageId });
});

export const dynamic = "force-dynamic";
