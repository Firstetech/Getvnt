import { json, errorResponse } from "@/lib/http";
import { cookies } from "next/headers";
import { randomToken } from "@/lib/crypto";

const DEMO_SESSION_COOKIE = "getvnt_demo_session";
const DEMO_SESSION_DAYS = 30;

function cookieOptions(maxAgeSeconds: number) {
  const appUrl = process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "";
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: appUrl.startsWith("https://"),
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = body.email || "demo@getvnt.com";
    
    // Create a demo session token
    const sessionId = randomToken(32);
    
    // Set demo session cookie
    const store = await cookies();
    store.set(DEMO_SESSION_COOKIE, sessionId, cookieOptions(DEMO_SESSION_DAYS * 24 * 3600));
    
    return json({
      user: {
        id: "demo-user-1",
        email,
        firstName: "Demo",
        lastName: "User",
        role: "owner",
        tenantId: "demo-tenant-1",
      },
      tenant: { id: "demo-tenant-1", name: "Demo Workspace", slug: "demo", plan: "pro" },
    });
  } catch (err) {
    return errorResponse(err);
  }
}