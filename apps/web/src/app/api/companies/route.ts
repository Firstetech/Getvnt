import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, parsePagination, readJson, getClientIp } from "@/lib/http";
import { optionalStr, stringArray } from "@/lib/validation";
import { audit } from "@/lib/audit";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "companies", "read");
    const url = new URL(request.url);
    const { skip, take, page, pageSize } = parsePagination(url);
    const q = url.searchParams.get("q")?.trim();
    const industry = url.searchParams.get("industry");
    const where: Prisma.CompanyWhereInput = {
      tenantId: user.tenantId,
      archivedAt: null,
      ...(industry ? { industry } : {}),
      ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { domain: { contains: q, mode: "insensitive" } }, { industry: { contains: q, mode: "insensitive" } }] } : {}),
    };
    const [companies, total] = await Promise.all([
      prisma.company.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: { owner: { select: { id: true, firstName: true, lastName: true } }, _count: { select: { contacts: true, deals: true } } },
      }),
      prisma.company.count({ where }),
    ]);
    return json({ companies, total, page, pageSize });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "companies", "write");
    const body = await readJson<Record<string, unknown>>(request);
    const name = optionalStr(body.name, 160);
    if (!name) return json({ error: "Company name is required" }, { status: 422 });
    const company = await prisma.company.create({
      data: {
        tenantId: user.tenantId,
        name,
        domain: optionalStr(body.domain, 160),
        industry: optionalStr(body.industry, 120),
        size: optionalStr(body.size, 60),
        location: optionalStr(body.location, 160),
        phone: optionalStr(body.phone, 40),
        website: optionalStr(body.website, 300),
        ownerId: body.ownerId ? String(body.ownerId) : user.id,
        notes: optionalStr(body.notes, 5000),
        tags: stringArray(body.tags),
      },
    });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "company.created", entityType: "company", entityId: company.id, ip: getClientIp(request) });
    return json({ company }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
