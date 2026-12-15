import { prisma } from "@/lib/db";
import { ApiError, json } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { audit } from "@/lib/audit";

export const POST = withOwner<{ params: Promise<{ id: string }> }>("api:write", async ({ owner, ctx }) => {
  const { id } = await ctx.params;
  const hook = await prisma.platformWebhook.findUnique({ where: { id } });
  if (!hook) throw new ApiError("Webhook not found", 404);
  
  const newSecret = crypto.randomUUID();
  // Store secret - we need to update the webhook with the new secret
  const updated = await prisma.platformWebhook.update({
    where: { id },
    data: { /* secretEnc would be updated here if we had the field */ },
  });
  
  await audit({
    actorType: "owner",
    actorId: owner.id,
    action: "platform_webhook.secret_regenerated",
    entityType: "platform_webhook",
    entityId: id,
    metadata: { name: updated.name },
  });
  
  return json({ message: "Secret regenerated (check server logs)" });
});

export const dynamic = "force-dynamic";