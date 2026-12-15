import { prisma } from "@/lib/db";
import { ApiError, errorResponse, getClientIp, json, readJson } from "@/lib/http";
import { email as emailField, str } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { authenticate, registerUser, setUserSessionCookie } from "@/lib/auth";
import { bootstrapTenant } from "@/lib/tenant-bootstrap";
import { installAllTemplates } from "@/lib/automation/templates";
import { audit } from "@/lib/audit";
import { entitlementsFromPlan } from "@/lib/entitlements";
import { assertPasswordPolicy, getSecurityPolicy } from "@/lib/owner-config";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    rateLimit(`register:${ip}`, 10, 60 * 60_000);
    const body = await readJson<Record<string, unknown>>(request);

    const platform = await prisma.platformSettings.findUnique({ where: { id: "singleton" } });
    if (platform && platform.allowPublicRegistration === false) {
      throw new ApiError("Public registration is disabled. Contact your administrator.", 403);
    }

    const companyName = str(body.company ?? body.companyName, "Company name", { min: 2, max: 80 });
    const userEmail = emailField(body.email);
    const password = str(body.password, "Password", { min: 8, max: 200 });
    const securityPolicy = await getSecurityPolicy();
    assertPasswordPolicy(password, securityPolicy);
    const fullName = str(body.name ?? body.fullName ?? "", "Name", { min: 2, max: 80 });
    const [firstName, ...rest] = fullName.split(" ");
    const lastName = rest.join(" ") || null;

    if (await prisma.user.findUnique({ where: { email: userEmail } })) {
      throw new ApiError("An account with this email already exists", 409);
    }

    const tenant = await bootstrapTenant({ name: companyName, email: userEmail, planKey: "starter", timezone: "UTC" });
    const { userId } = await registerUser({ email: userEmail, password, firstName, lastName, tenantId: tenant.id });
    await installAllTemplates(tenant.id, tenant.timezone);

    const sessionId = await authenticate(userEmail, password);
    await setUserSessionCookie(sessionId);

    await audit({ tenantId: tenant.id, actorType: "user", actorId: userId, action: "auth.register", entityType: "tenant", entityId: tenant.id, ip, userAgent: request.headers.get("user-agent") });

    const dbUser = await prisma.user.findUnique({ where: { id: userId } });
    return json(
      {
        user: { id: userId, email: userEmail, firstName, lastName, role: dbUser?.role ?? "owner" },
        tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug, plan: tenant.plan?.key ?? null },
        entitlements: entitlementsFromPlan(tenant.plan),
      },
      { status: 201 },
    );
  } catch (err) {
    return errorResponse(err);
  }
}
