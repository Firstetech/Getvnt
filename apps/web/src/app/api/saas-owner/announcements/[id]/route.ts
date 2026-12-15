import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { oneOf } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { dispatchPlatformEvent } from "@/lib/platform-webhooks";

const LEVELS = ["info", "success", "warning"] as const;
const STATUSES = ["draft", "published", "archived"] as const;

export const PATCH = withOwner<{ params: Promise<{ id: string }> }>("announcements:write", async ({ owner, request, ctx }) => {
  const { id } = await ctx.params;
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) throw new ApiError("Announcement not found", 404);
  const body = await readJson<Record<string, unknown>>(request);
  const status = body.status !== undefined ? oneOf(body.status, STATUSES, "status") : undefined;

  const data: Record<string, unknown> = {};
  if (body.title !== undefined) data.title = String(body.title).slice(0, 120);
  if (body.body !== undefined) data.body = String(body.body).slice(0, 5000);
  if (body.level !== undefined) data.level = oneOf(body.level, LEVELS, "level");
  if (body.audience !== undefined) {
    const audience = String(body.audience);
    if (!(audience === "all" || /^plan:[a-z0-9_-]{1,40}$/.test(audience) || /^tenant:[a-zA-Z0-9]{1,40}$/.test(audience))) {
      throw new ApiError("audience must be all, plan:<key> or tenant:<id>", 422);
    }
    data.audience = audience;
  }
  if (status) data.status = status;
  if (status === "published") data.publishAt = existing.publishAt ?? new Date();
  if (body.expiresAt !== undefined) {
    const d = body.expiresAt ? new Date(String(body.expiresAt)) : null;
    if (d && Number.isNaN(d.getTime())) throw new ApiError("expiresAt must be a valid date", 422);
    data.expiresAt = d;
  }

  const updated = await prisma.announcement.update({ where: { id }, data });
  await audit({ actorType: "owner", actorId: owner.id, action: status === "published" ? "announcement.published" : "announcement.updated", entityType: "announcement", entityId: id, metadata: { title: updated.title, status: updated.status } });
  if (status === "published" && existing.status !== "published") {
    await dispatchPlatformEvent("announcement.published", { id, title: updated.title, audience: updated.audience });
  }
  return json({ announcement: updated });
});

export const DELETE = withOwner<{ params: Promise<{ id: string }> }>("announcements:write", async ({ owner, ctx }) => {
  const { id } = await ctx.params;
  const deleted = await prisma.announcement.delete({ where: { id } }).catch(() => null);
  if (!deleted) throw new ApiError("Announcement not found", 404);
  await audit({ actorType: "owner", actorId: owner.id, action: "announcement.deleted", entityType: "announcement", entityId: id, metadata: { title: deleted.title } });
  return json({ deleted: true });
});

export const dynamic = "force-dynamic";
