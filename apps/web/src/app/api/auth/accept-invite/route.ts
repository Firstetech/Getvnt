import { prisma } from "@/lib/db";
import { ApiError, errorResponse, json, readJson } from "@/lib/http";
import { str } from "@/lib/validation";
import { hashPassword } from "@/lib/crypto";
import { authenticate, setUserSessionCookie } from "@/lib/auth";
import { audit } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const body = await readJson<Record<string, unknown>>(request);
    const token = str(body.token, "Invite token", { min: 10, max: 200 });
    const password = str(body.password, "Password", { min: 8, max: 200 });
    const fullName = str(body.name ?? body.fullName ?? "", "Name", { min: 2, max: 120 });

    const invite = await prisma.invite.findUnique({ where: { token } });
    if (!invite || invite.acceptedAt) throw new ApiError("This invitation is invalid or has already been used", 404);
    if (invite.expiresAt.getTime() < Date.now()) throw new ApiError("This invitation has expired. Ask your administrator to send a new one.", 410);

    const existing = await prisma.user.findUnique({ where: { email: invite.email } });
    if (existing) throw new ApiError("An account with this email already exists. Please sign in.", 409);

    const [firstName, ...rest] = fullName.split(" ");
    const user = await prisma.user.create({
      data: {
        tenantId: invite.tenantId,
        email: invite.email,
        passwordHash: await hashPassword(password),
        firstName: firstName || fullName,
        lastName: rest.join(" ") || null,
        role: invite.role,
        status: "active",
      },
    });
    await prisma.invite.update({ where: { id: invite.id }, data: { acceptedAt: new Date() } });

    const sessionId = await authenticate(invite.email, password);
    await setUserSessionCookie(sessionId);
    await audit({ tenantId: invite.tenantId, actorType: "user", actorId: user.id, action: "team.invite_accepted", entityType: "user", entityId: user.id });
    return json({ ok: true, user: { id: user.id, email: user.email, role: user.role } }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
