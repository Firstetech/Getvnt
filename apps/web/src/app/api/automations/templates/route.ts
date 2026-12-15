import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json } from "@/lib/http";
import { AUTOMATION_TEMPLATES } from "@/lib/automation/templates";

export async function GET() {
  try {
    const user = await requireUser();
    requirePermission(user, "automations", "read");
    const installed = await prisma.automation.findMany({
      where: { tenantId: user.tenantId, templateKey: { not: null } },
      select: { templateKey: true, id: true, isActive: true, isPaused: true },
    });
    const map = new Map(installed.map((i) => [i.templateKey, i]));
    return json({
      templates: AUTOMATION_TEMPLATES.map((t) => ({
        ...t,
        installed: map.has(t.key),
        automationId: map.get(t.key)?.id ?? null,
        isActive: map.get(t.key)?.isActive ?? false,
        isPaused: map.get(t.key)?.isPaused ?? false,
      })),
      installedCount: installed.length,
      total: AUTOMATION_TEMPLATES.length,
    });
  } catch (err) {
    // Demo fallback when database is unavailable
    if (err instanceof Error && err.message.includes("Can't reach database")) {
      return json({
        templates: AUTOMATION_TEMPLATES.map((t) => ({
          ...t,
          installed: false,
          automationId: null,
          isActive: false,
          isPaused: false,
        })),
        installedCount: 0,
        total: AUTOMATION_TEMPLATES.length,
      });
    }
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
