import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { isManagerial } from "@/lib/rbac";
import { ApiError, errorResponse, getOrigin, json, readJson } from "@/lib/http";
import { email as emailField, oneOf, optionalStr } from "@/lib/validation";
import { randomToken } from "@/lib/crypto";
import { requireWithinLimit } from "@/lib/entitlements";
import { audit } from "@/lib/audit";

const ROLES = ["admin", "manager", "sales_rep", "support_rep"] as const;

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!isManagerial(user) || !["owner", "admin"].includes(user.role)) {
      throw new ApiError("Only workspace owners and administrators can invite team members", 403);
    }
    await requireWithinLimit(user.tenantId, "users");
    const body = await readJson<Record<string, unknown>>(request);
    const inviteEmail = emailField(body.email);
    const role = oneOf(body.role, ROLES, "role", "sales_rep");

    const existingUser = await prisma.user.findUnique({ where: { email: inviteEmail } });
    if (existingUser) throw new ApiError("A user with this email already exists", 409);

    const pending = await prisma.invite.findFirst({ where: { tenantId: user.tenantId, email: inviteEmail, acceptedAt: null } });
    if (pending) {
      return json({ invite: pending, inviteUrl: `${getOrigin(request)}/auth/accept-invite?token=${pending.token}`, alreadyPending: true });
    }

    const token = randomToken(24);
    const invite = await prisma.invite.create({
      data: {
        tenantId: user.tenantId,
        email: inviteEmail,
        role,
        token,
        expiresAt: new Date(Date.now() + 7 * 86400_000),
      },
    });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "team.invited", entityType: "invite", entityId: invite.id, metadata: { email: inviteEmail, role } });
    return json(
      {
        invite: { id: invite.id, email: invite.email, role: invite.role, expiresAt: invite.expiresAt },
        inviteUrl: `${getOrigin(request)}/auth/accept-invite?token=${token}`,
        note: optionalStr(body.note, 300) ?? undefined,
      },
      { status: 201 },
    );
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
