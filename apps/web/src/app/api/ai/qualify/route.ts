import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson } from "@/lib/http";
import { num, optionalStr } from "@/lib/validation";
import { qualifyLead } from "@/lib/ai";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "ai", "read");
    const body = await readJson<Record<string, unknown>>(request);
    const result = qualifyLead({
      fullName: optionalStr(body.fullName, 120) ?? undefined,
      email: optionalStr(body.email, 254) ?? undefined,
      company: optionalStr(body.company, 160),
      jobTitle: optionalStr(body.jobTitle, 120),
      phone: optionalStr(body.phone, 40),
      source: body.source ? String(body.source) : "manual",
      notes: optionalStr(body.notes, 2000),
      message: optionalStr(body.message, 2000),
      value: body.value !== undefined ? num(body.value, "value", { min: 0 }) : null,
    });
    return json(result);
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
