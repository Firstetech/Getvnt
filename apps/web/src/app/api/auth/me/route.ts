import { errorResponse, json } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { permissionsFor, ROLE_PERMISSIONS } from "@/lib/rbac";
import { getTenantContext } from "@/lib/entitlements";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const user = await requireUser();
    const [ctx, tenant] = await Promise.all([
      getTenantContext(user.tenantId),
      prisma.tenant.findUnique({ where: { id: user.tenantId }, include: { plan: true } }),
    ]);
    return json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        tenantId: user.tenantId,
      },
      tenant: {
        id: tenant!.id,
        name: tenant!.name,
        slug: tenant!.slug,
        status: tenant!.status,
        timezone: tenant!.timezone,
        currency: tenant!.currency,
        plan: tenant!.plan,
        branding: {
          logoLightUrl: tenant!.logoLightUrl,
          logoDarkUrl: tenant!.logoDarkUrl,
          faviconUrl: tenant!.faviconUrl,
          primaryColor: tenant!.primaryColor,
          secondaryColor: tenant!.secondaryColor,
          accentColor: tenant!.accentColor,
          headingFont: tenant!.headingFont,
          bodyFont: tenant!.bodyFont,
        },
      },
      permissions: permissionsFor(user),
      roles: ROLE_PERMISSIONS,
      entitlements: ctx.entitlements,
      limits: ctx.limits,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
