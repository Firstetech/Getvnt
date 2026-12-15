import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, parsePagination, readJson, getClientIp } from "@/lib/http";
import { jsonObject, optionalStr, str, stringArray } from "@/lib/validation";
import { requireWithinLimit } from "@/lib/entitlements";
import { audit } from "@/lib/audit";

function contactName(c: { firstName: string; lastName: string }) {
  return `${c.firstName} ${c.lastName}`.trim();
}

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "contacts", "read");
    const url = new URL(request.url);
    const { skip, take, page, pageSize } = parsePagination(url);
    const q = url.searchParams.get("q")?.trim();
    const status = url.searchParams.get("status");
    const companyId = url.searchParams.get("companyId");
    const where: Prisma.ContactWhereInput = {
      tenantId: user.tenantId,
      archivedAt: null,
      ...(status ? { status: status as Prisma.ContactWhereInput["status"] } : {}),
      ...(companyId ? { companyId } : {}),
      ...(q
        ? {
            OR: [
              { firstName: { contains: q, mode: "insensitive" } },
              { lastName: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { companyName: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };
    const [contacts, total] = await Promise.all([
      prisma.contact.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: {
          company: { select: { id: true, name: true } },
          owner: { select: { id: true, firstName: true, lastName: true } },
          lead: { select: { id: true, leadScore: true, qualificationCategory: true } },
          _count: { select: { deals: true, activities: true } },
        },
      }),
      prisma.contact.count({ where }),
    ]);
    return json({
      contacts: contacts.map((c) => ({ ...c, name: contactName(c), companyLabel: c.company?.name ?? c.companyName ?? null })),
      total,
      page,
      pageSize,
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "contacts", "write");
    await requireWithinLimit(user.tenantId, "contacts");
    const body = await readJson<Record<string, unknown>>(request);

    const first = optionalStr(body.firstName, 80);
    const last = optionalStr(body.lastName, 80);
    const fallbackName = optionalStr(body.name, 160);
    const firstName = first || (fallbackName ? fallbackName.split(" ")[0]! : "");
    const lastName = last || (fallbackName ? fallbackName.split(" ").slice(1).join(" ") : "");
    if (!firstName && !lastName) return json({ error: "A contact name is required" }, { status: 422 });

    let companyId = body.companyId ? String(body.companyId) : null;
    const companyName = optionalStr(body.company ?? body.companyName, 160);
    if (companyId) {
      const company = await prisma.company.findFirst({ where: { id: companyId, tenantId: user.tenantId } });
      if (!company) return json({ error: "Company not found in this workspace" }, { status: 404 });
    } else if (companyName) {
      const existingCompany = await prisma.company.findFirst({ where: { tenantId: user.tenantId, name: { equals: companyName, mode: "insensitive" } } });
      if (existingCompany) companyId = existingCompany.id;
      else {
        const createdCompany = await prisma.company.create({ data: { tenantId: user.tenantId, name: companyName, ownerId: user.id } });
        companyId = createdCompany.id;
      }
    }

    const contact = await prisma.contact.create({
      data: {
        tenantId: user.tenantId,
        firstName: firstName || "Unknown",
        lastName,
        email: optionalStr(body.email, 254)?.toLowerCase() ?? null,
        phone: optionalStr(body.phone, 40),
        companyId,
        companyName,
        jobTitle: optionalStr(body.jobTitle, 120),
        address: optionalStr(body.address, 300),
        status: ["lead", "prospect", "customer", "inactive"].includes(String(body.status)) ? (String(body.status) as "lead") : "prospect",
        ownerId: body.ownerId ? String(body.ownerId) : user.id,
        leadId: body.leadId ? String(body.leadId) : null,
        tags: stringArray(body.tags),
        customFields: (jsonObject(body.customFields) ?? undefined) as Prisma.InputJsonValue | undefined,
        notes: optionalStr(body.notes, 5000),
      },
      include: { company: true },
    });

    await prisma.activity.create({
      data: { tenantId: user.tenantId, type: "note", subject: `Contact created: ${contactName(contact)}`, relatedContactId: contact.id, direction: "internal", ownerId: user.id },
    });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "contact.created", entityType: "contact", entityId: contact.id, ip: getClientIp(request) });
    return json({ contact: { ...contact, name: contactName(contact) } }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
