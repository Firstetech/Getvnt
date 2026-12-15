import { errorResponse, getClientIp, json, readJson } from "@/lib/http";
import { email as emailField, str } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { authenticateOwner, setOwnerSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { assertIpAllowed, getSecurityPolicy } from "@/lib/owner-config";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    rateLimit(`owner-login:${ip}`, 10, 15 * 60_000);
    const policy = await getSecurityPolicy();
    assertIpAllowed(ip, policy.ipAllowlist);
    const body = await readJson<Record<string, unknown>>(request);
    const ownerEmail = emailField(body.email);
    const password = str(body.password, "Password", { min: 1, max: 200 });
    let sessionId: string;
    try {
      sessionId = await authenticateOwner(ownerEmail, password);
    } catch (err) {
      await audit({ actorType: "owner", actorId: null, action: "owner.login_failed", entityType: "owner", ip, metadata: { email: ownerEmail } });
      throw err;
    }
    await setOwnerSessionCookie(sessionId);
    const owner = await prisma.owner.findUnique({ where: { email: ownerEmail } });
    await audit({ actorType: "owner", actorId: owner!.id, action: "owner.login", entityType: "owner", entityId: owner!.id, ip });
    return json({ owner: { id: owner!.id, email: owner!.email, name: owner!.name, role: owner!.role } });
  } catch (err) {
    return errorResponse(err);
  }
}
