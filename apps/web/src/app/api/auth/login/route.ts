import { errorResponse, getClientIp, json, readJson } from "@/lib/http";
import { email as emailField, str } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { authenticate, setUserSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    rateLimit(`login:${ip}`, 20, 15 * 60_000);
    const body = await readJson<Record<string, unknown>>(request);
    const userEmail = emailField(body.email);
    const password = str(body.password, "Password", { min: 1, max: 200 });

    const sessionId = await authenticate(userEmail, password);
    await setUserSessionCookie(sessionId);

    const user = await prisma.user.findUnique({
      where: { email: userEmail },
      include: { tenant: { include: { plan: true } } },
    });
    return json({
      user: {
        id: user!.id,
        email: user!.email,
        firstName: user!.firstName,
        lastName: user!.lastName,
        role: user!.role,
        tenantId: user!.tenantId,
      },
      tenant: { id: user!.tenant.id, name: user!.tenant.name, slug: user!.tenant.slug, plan: user!.tenant.plan?.key ?? null },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
