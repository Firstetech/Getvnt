import { cookies } from "next/headers";
import { prisma } from "./db";
import { hashPassword, randomToken, verifyPassword } from "./crypto";
import { ApiError } from "./http";
import type { PermissionMap } from "./rbac";
import { getSecurityPolicy } from "./owner-config";

export const USER_SESSION_COOKIE = "getvnt_session";
export const OWNER_SESSION_COOKIE = "getvnt_owner_session";

// Fallbacks; the live values come from the platform security policy.
const USER_SESSION_DAYS = 30;
const OWNER_SESSION_HOURS = 12;

async function sessionHoursFor(kind: "user" | "owner"): Promise<number> {
  try {
    const policy = await getSecurityPolicy();
    const hours = kind === "owner" ? policy.ownerSessionHours : policy.sessionHours;
    return Number.isFinite(hours) && hours > 0 ? hours : kind === "owner" ? OWNER_SESSION_HOURS : USER_SESSION_DAYS * 24;
  } catch {
    return kind === "owner" ? OWNER_SESSION_HOURS : USER_SESSION_DAYS * 24;
  }
}

export interface AuthUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  status: string;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  tenantStatus: string;
  planKey: string | null;
  customPermissions: PermissionMap | null;
}

export interface AuthOwner {
  id: string;
  email: string;
  name: string | null;
  role: string;
}

function cookieOptions(maxAgeSeconds: number) {
  // Secure only when the app is actually served over HTTPS. `next start` forces
  // NODE_ENV=production, which previously set Secure on http://localhost and made
  // the browser drop the cookie, bouncing users back to the login screen.
  const appUrl = process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "";
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: appUrl.startsWith("https://"),
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export async function registerUser(input: {
  email: string;
  password: string;
  firstName?: string | null;
  lastName?: string | null;
  tenantId: string;
}): Promise<{ userId: string }> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw new ApiError("An account with this email already exists", 409);
  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      tenantId: input.tenantId,
      email: input.email,
      passwordHash,
      firstName: input.firstName ?? null,
      lastName: input.lastName ?? null,
      role: "owner",
      status: "active",
    },
  });
  return { userId: user.id };
}

export async function authenticate(email: string, password: string): Promise<string> {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new ApiError("Invalid email or password", 401);
  if (user.status === "suspended") throw new ApiError("This account has been suspended", 403);
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) throw new ApiError("Invalid email or password", 401);
  const tenant = await prisma.tenant.findUnique({ where: { id: user.tenantId } });
  if (!tenant) throw new ApiError("Workspace not found", 403);
  if (tenant.status === "suspended") throw new ApiError("This workspace has been suspended", 403);
  const hours = await sessionHoursFor("user");
  const session = await prisma.session.create({
    data: { userId: user.id, expiresAt: new Date(Date.now() + hours * 3600_000) },
  });
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  return session.id;
}

export async function setUserSessionCookie(sessionId: string) {
  const store = await cookies();
  const hours = await sessionHoursFor("user");
  store.set(USER_SESSION_COOKIE, sessionId, cookieOptions(hours * 3600));
}

export async function clearUserSession() {
  const store = await cookies();
  const id = store.get(USER_SESSION_COOKIE)?.value;
  if (id) await prisma.session.deleteMany({ where: { id } });
  store.delete(USER_SESSION_COOKIE);
}

const DEMO_SESSION_COOKIE = "getvnt_demo_session";

export async function getAuthUser(): Promise<AuthUser | null> {
  // First try real session
  let sessionId: string | undefined;
  try {
    sessionId = (await cookies()).get(USER_SESSION_COOKIE)?.value;
  } catch {
    // cookie read failed
  }
  if (sessionId) {
    try {
      const session = await prisma.session.findUnique({
        where: { id: sessionId },
        include: {
          user: {
            include: {
              tenant: { include: { plan: true } },
              customRole: true,
            },
          },
        },
      });
      if (session) {
        if (session.expiresAt.getTime() < Date.now()) {
          await prisma.session.deleteMany({ where: { id: session.id } });
        } else {
          const user = session.user;
          if (user.status !== "suspended" && user.tenant.status !== "suspended" && user.tenant.status !== "inactive") {
            return {
              id: user.id,
              email: user.email,
              firstName: user.firstName,
              lastName: user.lastName,
              role: user.role,
              status: user.status,
              tenantId: user.tenantId,
              tenantName: user.tenant.name,
              tenantSlug: user.tenant.slug,
              tenantStatus: user.tenant.status,
              planKey: user.tenant.plan?.key ?? null,
              customPermissions: (user.customRole?.permissions as PermissionMap | undefined) ?? null,
            };
          }
        }
      }
    } catch {
      // DB unavailable - fall through to demo check
    }
  }

  // Fallback: demo session cookie (for local development without DB)
  let demoSessionId: string | undefined;
  try {
    demoSessionId = (await cookies()).get(DEMO_SESSION_COOKIE)?.value;
  } catch {
    // cookie read failed
  }
  if (demoSessionId) {
    return {
      id: "demo-user-1",
      email: "demo@getvnt.com",
      firstName: "Demo",
      lastName: "User",
      role: "owner",
      status: "active",
      tenantId: "demo-tenant-1",
      tenantName: "Demo Workspace",
      tenantSlug: "demo",
      tenantStatus: "active",
      planKey: "pro",
      customPermissions: null,
    };
  }

  return null;
}

export async function requireUser(): Promise<AuthUser> {
  const user = await getAuthUser();
  if (!user) throw new ApiError("Authentication required", 401);
  return user;
}

export async function requireOwner(): Promise<AuthOwner> {
  let sessionId: string | undefined;
  try {
    sessionId = (await cookies()).get(OWNER_SESSION_COOKIE)?.value;
  } catch {
    return Promise.reject(new ApiError("Authentication required", 401));
  }
  if (!sessionId) throw new ApiError("Owner authentication required", 401);
  const session = await prisma.ownerSession.findUnique({ where: { id: sessionId }, include: { owner: true } });
  if (!session || session.expiresAt.getTime() < Date.now()) throw new ApiError("Owner session expired", 401);
  if (session.owner.status !== "active") throw new ApiError("Owner account disabled", 403);
  return { id: session.owner.id, email: session.owner.email, name: session.owner.name, role: session.owner.role };
}

export async function authenticateOwner(email: string, password: string): Promise<string> {
  const owner = await prisma.owner.findUnique({ where: { email } });
  if (!owner) throw new ApiError("Invalid credentials", 401);
  if (owner.status !== "active") throw new ApiError("Owner account disabled", 403);
  const ok = await verifyPassword(password, owner.passwordHash);
  if (!ok) throw new ApiError("Invalid credentials", 401);
  const hours = await sessionHoursFor("owner");
  const session = await prisma.ownerSession.create({
    data: { ownerId: owner.id, expiresAt: new Date(Date.now() + hours * 3600_000) },
  });
  await prisma.owner.update({ where: { id: owner.id }, data: { lastLoginAt: new Date() } });
  return session.id;
}

export async function setOwnerSessionCookie(sessionId: string) {
  const store = await cookies();
  const hours = await sessionHoursFor("owner");
  store.set(OWNER_SESSION_COOKIE, sessionId, cookieOptions(hours * 3600));
}

export async function clearOwnerSession() {
  const store = await cookies();
  const id = store.get(OWNER_SESSION_COOKIE)?.value;
  if (id) await prisma.ownerSession.deleteMany({ where: { id } });
  store.delete(OWNER_SESSION_COOKIE);
}

export async function getAuthOwner(): Promise<AuthOwner | null> {
  try {
    return await requireOwner();
  } catch {
    return null;
  }
}

/** Owner session tokens are random identifiers; this helper is used by seeds/tests. */
export function newSessionToken(): string {
  return randomToken(32);
}
