import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { str, stringArray, optionalStr } from "@/lib/validation";
import { encryptJson, randomToken } from "@/lib/crypto";
import { audit } from "@/lib/audit";
import { PLATFORM_EVENTS } from "@/lib/platform-webhooks";

function validateUrl(value: unknown): string {
  const url = str(value, "URL", { min: 8, max: 500 });
  if (!/^https?:\/\//.test(url)) throw new ApiError("Webhook URL must start with http:// or https://", 422);
  return url;
}

export const GET = withOwner("api:read", async () => {
  const hooks = await prisma.platformWebhook.findMany({ orderBy: { createdAt: "desc" } });
  return json({
    webhooks: hooks.map((h) => ({
      id: h.id,
      name: h.name,
      url: h.url,
      events: h.events,
      isActive: h.isActive,
      lastDeliveryAt: h.lastDeliveryAt,
      lastStatus: h.lastStatus,
      lastError: h.lastError,
      createdAt: h.createdAt,
      hasSecret: Boolean(h.secretEnc),
    })),
    events: PLATFORM_EVENTS,
  });
});

export const POST = withOwner("api:write", async ({ owner, request }) => {
  const body = await readJson<Record<string, unknown>>(request);
  const name = str(body.name, "Name", { min: 2, max: 80 });
  const url = validateUrl(body.url);
  const events = stringArray(body.events).filter((e) => (PLATFORM_EVENTS as readonly string[]).includes(e));
  const secret = optionalStr(body.secret, 200) || randomToken(24);

  const created = await prisma.platformWebhook.create({
    data: { name, url, events, secretEnc: encryptJson({ v: secret }), isActive: body.isActive === undefined ? true : Boolean(body.isActive) },
  });
  await audit({ actorType: "owner", actorId: owner.id, action: "platform_webhook.created", entityType: "platform_webhook", entityId: created.id, metadata: { name, url, events } });
  return json(
    {
      webhook: { id: created.id, name: created.name, url: created.url, events: created.events, isActive: created.isActive, createdAt: created.createdAt },
      // Signing secret shown once so the receiver can verify signatures.
      secret,
    },
    { status: 201 },
  );
});

export const dynamic = "force-dynamic";
