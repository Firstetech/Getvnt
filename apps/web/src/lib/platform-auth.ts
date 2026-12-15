import { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "./db";
import { verifyPassword, randomToken } from "./crypto";
import { ApiError } from "./http";

export const PLATFORM_SESSION_COOKIE = "getvnt_platform_session";

export interface PlatformSession {
  user: {
    id: string;
    email: string;
    name: string | null;
    role: string;
  };
  expiresAt: Date;
}

async function getPlatformSession(): Promise<PlatformSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(PLATFORM_SESSION_COOKIE)?.value;
  
  if (!token) return null;
  
  const session = await prisma.platformSession.findUnique({
    where: { token },
    include: { staff: { include: { role: true } } },
  });
  
  if (!session || session.expiresAt < new Date()) {
    if (session) {
      await prisma.platformSession.delete({ where: { token } });
    }
    return null;
  }
  
  return {
    user: {
      id: session.staff.id,
      email: session.staff.email,
      name: session.staff.name,
      role: session.staff.role?.name || "none",
    },
    expiresAt: session.expiresAt,
  };
}

export async function requirePlatformAuth(req: NextRequest): Promise<PlatformSession> {
  const session = await getPlatformSession();
  
  if (!session) {
    throw new ApiError("Platform authentication required", 401);
  }
  
  // Check if staff is active
  const staff = await prisma.platformStaff.findUnique({
    where: { id: session.user.id },
  });
  
  if (!staff || staff.status !== "active") {
    throw new ApiError("Platform access denied", 403);
  }
  
  return session;
}

export async function requirePlatformRole(req: NextRequest, requiredRole: string): Promise<PlatformSession> {
  const session = await requirePlatformAuth(req);
  
  const staff = await prisma.platformStaff.findUnique({
    where: { id: session.user.id },
    include: { role: true },
  });
  
  if (!staff || !staff.role) {
    throw new ApiError("Platform access denied", 403);
  }
  
  // Check role hierarchy
  const roleHierarchy: Record<string, number> = {
    super_admin: 4,
    admin: 3,
    support: 2,
    viewer: 1,
  };
  
  const userLevel = roleHierarchy[staff.role.name] || 0;
  const requiredLevel = roleHierarchy[requiredRole] || 0;
  
  if (userLevel < requiredLevel) {
    throw new ApiError(`Requires ${requiredRole} role`, 403);
  }
  
  return session;
}

export async function createPlatformSession(staffId: string): Promise<string> {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
  
  await prisma.platformSession.create({
    data: {
      token,
      staffId,
      expiresAt,
    },
  });
  
  return token;
}

export async function destroyPlatformSession(token: string): Promise<void> {
  await prisma.platformSession.delete({ where: { token } }).catch(() => {});
}

export function platformSessionCookie(token: string, maxAgeSeconds: number) {
  return {
    name: PLATFORM_SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    maxAge: maxAgeSeconds,
    path: "/",
  };
}