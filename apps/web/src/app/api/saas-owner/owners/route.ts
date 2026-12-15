import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { email as emailField, oneOf, optionalStr, str } from "@/lib/validation";
import { hashPassword } from "@/lib/crypto";
import { audit } from "@/lib/audit";
import { isOwnerRole } from "@/lib/owner-rbac";
import { assertPasswordPolicy, getSecurityPolicy } from "@/lib/owner-config";

const ROLES = ["super_admin", "platform_admin", "support_admin", "billing_admin", "readonly"] as const;
const STATUSES = ["active", "suspended"] as const;

export const GET = withOwner("owners:read", async () => {
  const owners = await prisma.owner.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, email: true, name: true, role: true, status: true, lastLoginAt: true, createdAt: true, _count: { select: { sessions: true } } },
  });
  return json({ owners });
});

export const POST = withOwner("owners:write", async ({ owner, request }) => {
  const body = await readJson<Record<string, unknown>>(request);
  const email = emailField(body.email);
  const name = optionalStr(body.name, 120) ?? email;
  const password = str(body.password, "Password", { min: 8, max: 200 });
  const policy = await getSecurityPolicy();
  assertPasswordPolicy(password, policy);
  const role = oneOf(body.role, ROLES, "role", "platform_admin");
  if (!isOwnerRole(role)) throw new ApiError("Unknown platform role", 422);

  if (await prisma.owner.findUnique({ where: { email } })) throw new ApiError("An owner with this email already exists", 409);
  const created = await prisma.owner.create({
    data: { email, name, role, passwordHash: await hashPassword(password), status: "active" },
    select: { id: true, email: true, name: true, role: true, status: true, createdAt: true },
  });
  await audit({ actorType: "owner", actorId: owner.id, action: "owner_account.created", entityType: "owner", entityId: created.id, metadata: { email, role } });
  return json({ owner: created }, { status: 201 });
});

export const dynamic = "force-dynamic";
