import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePlatformAuth, requirePlatformRole } from "@/lib/platform-auth";

export async function GET(req: NextRequest) {
  try {
    await requirePlatformAuth(req);
    
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;
    
    const [records, total] = await Promise.all([
      prisma.clientIdHistory.findMany({
        skip,
        take: limit,
        orderBy: { changedAt: "desc" },
      }),
      prisma.clientIdHistory.count(),
    ]);
    
    // Fetch staff info for changedBy
    const staffIds = [...new Set(records.map(r => r.changedBy))];
    const staff = await prisma.platformStaff.findMany({
      where: { id: { in: staffIds } },
      select: { id: true, email: true, name: true },
    });
    const staffMap = new Map(staff.map(s => [s.id, s]));
    
    return NextResponse.json({ 
      records: records.map(r => {
        const s = staffMap.get(r.changedBy);
        return {
          id: r.id,
          tenantId: r.tenantId,
          oldClientId: r.oldClientId,
          newClientId: r.newClientId,
          changedBy: s?.name || s?.email || "Unknown",
          changedAt: r.changedAt.toISOString(),
          reason: r.reason,
        };
      }),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    console.error("GET /api/platform/client-id-history error:", error);
    return NextResponse.json({ error: error.message || "Unauthorized" }, { status: error.status || 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await requirePlatformRole(req, "super_admin");
    
    const body = await req.json();
    const { oldClientId, newClientId, reason } = body;
    
    if (!oldClientId || !newClientId || !reason) {
      return NextResponse.json({ error: "oldClientId, newClientId, and reason are required" }, { status: 400 });
    }
    
    const session = await requirePlatformAuth(req);
    let staff = await prisma.platformStaff.findUnique({ where: { id: session.user.id } });
    
    if (!staff) {
      staff = await prisma.platformStaff.create({
        data: {
          id: session.user.id,
          email: session.user.email,
          name: session.user.name || session.user.email,
          passwordHash: "",
          roleId: "super_admin",
        },
      });
    }
    
    // Find tenant by old client ID
    const tenant = await prisma.tenant.findUnique({ where: { slug: oldClientId } });
    
    if (!tenant) {
      return NextResponse.json({ error: `Tenant with client ID ${oldClientId} not found` }, { status: 404 });
    }
    
    // Check if newClientId already exists
    const existing = await prisma.tenant.findUnique({ where: { slug: newClientId } });
    if (existing) {
      return NextResponse.json({ error: `Client ID ${newClientId} already exists` }, { status: 409 });
    }
    
    // Create history record
    const record = await prisma.clientIdHistory.create({
      data: {
        tenantId: tenant.id,
        oldClientId,
        newClientId,
        changedBy: staff.id,
        reason,
      },
    });
    
    // Update tenant slug
    await prisma.tenant.update({
      where: { id: tenant.id },
      data: { slug: newClientId },
    });
    
    // Log audit
    await prisma.platformAuditLog.create({
      data: {
        actorType: "staff",
        actorId: staff.id,
        actorName: staff.name || staff.email,
        action: "client_id_changed",
        entityType: "ClientIdHistory",
        entityId: record.id,
        metadata: { oldClientId, newClientId, reason, tenantId: tenant.id },
      },
    });
    
    return NextResponse.json({
      record: {
        id: record.id,
        tenantId: record.tenantId,
        oldClientId: record.oldClientId,
        newClientId: record.newClientId,
        changedBy: staff.name || staff.email,
        changedAt: record.changedAt.toISOString(),
        reason: record.reason,
      },
    });
  } catch (error: any) {
    console.error("POST /api/platform/client-id-history error:", error);
    return NextResponse.json({ error: error.message || "Internal error" }, { status: error.status || 500 });
  }
}