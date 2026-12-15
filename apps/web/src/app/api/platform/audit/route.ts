import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePlatformAuth, requirePlatformRole } from "@/lib/platform-auth";

export async function GET(req: NextRequest) {
  try {
    await requirePlatformAuth(req);
    
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "100");
    const skip = (page - 1) * limit;
    const actorType = searchParams.get("actorType");
    const action = searchParams.get("action");
    const entityType = searchParams.get("entityType");
    
    const where: any = {};
    if (actorType) where.actorType = actorType;
    if (action) where.action = { contains: action };
    if (entityType) where.entityType = entityType;
    
    const [logs, total] = await Promise.all([
      prisma.platformAuditLog.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        where,
      }),
      prisma.platformAuditLog.count({ where }),
    ]);
    
    return NextResponse.json({ 
      logs: logs.map(l => ({
        id: l.id,
        actorType: l.actorType,
        actorName: l.actorName,
        action: l.action,
        entityType: l.entityType,
        entityId: l.entityId,
        metadata: l.metadata,
        createdAt: l.createdAt.toISOString(),
      })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    console.error("GET /api/platform/audit error:", error);
    return NextResponse.json({ error: error.message || "Unauthorized" }, { status: error.status || 401 });
  }
}