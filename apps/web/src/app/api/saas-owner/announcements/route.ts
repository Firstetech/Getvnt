import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { oneOf, optionalStr, str } from "@/lib/validation";
import { audit } from "@/lib/audit";

const LEVELS = ["info", "success", "warning"] as const;
const STATUSES = ["draft", "published", "archived"] as const;

function validateAudience(value: unknown): string {
  const audience = String(value ?? "all");
  if (audience === "all" || /^plan:[a-z0-9_-]{1,40}$/.test(audience) || /^tenant:[a-zA-Z0-9]{1,40}$/.test(audience)) return audience;
  throw new ApiError("audience must be all, plan:<key> or tenant:<id>", 422);
}

function validateDate(value: unknown, field: string): Date | null {
  if (value === undefined || value === null || value === "") return null;
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) throw new ApiError(`${field} must be a valid date`, 422);
  return d;
}

export const GET = withOwner("announcements:read", async () => {
  const announcements = await prisma.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return json({
    announcements,
    totals: {
      draft: announcements.filter((a) => a.status === "draft").length,
      published: announcements.filter((a) => a.status === "published").length,
      archived: announcements.filter((a) => a.status === "archived").length,
    },
  });
});

export const POST = withOwner("announcements:write", async ({ owner, request }) => {
  const body = await readJson<Record<string, unknown>>(request);
  const status = oneOf(body.status, STATUSES, "status", "draft");
  const created = await prisma.announcement.create({
    data: {
      title: str(body.title, "Title", { min: 2, max: 120 }),
      body: str(body.body, "Body", { min: 2, max: 5000 }),
      level: oneOf(body.level, LEVELS, "level", "info"),
      audience: validateAudience(body.audience),
      status,
      publishAt: status === "published" ? (validateDate(body.publishAt, "publishAt") ?? new Date()) : validateDate(body.publishAt, "publishAt"),
      expiresAt: validateDate(body.expiresAt, "expiresAt"),
      createdById: owner.id,
    },
  });
  await audit({ actorType: "owner", actorId: owner.id, action: "announcement.created", entityType: "announcement", entityId: created.id, metadata: { title: created.title, status: created.status } });
  return json({ announcement: created }, { status: 201 });
});

export const dynamic = "force-dynamic";
