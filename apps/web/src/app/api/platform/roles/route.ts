import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePlatformAuth, requirePlatformRole } from "@/lib/platform-auth";

export async function GET(req: NextRequest) {
  try {
    await requirePlatformAuth(req);
    
    const roles = await prisma.platformRole.findMany({
      orderBy: { name: "asc" },
      include: {
        permissions: true,
        _count: { select: { staff: true } },
      },
    });
    
    return NextResponse.json({ 
      roles: roles.map(r => ({
        id: r.id,
        name: r.name,
        description: r.description,
        isSystem: r.isSystem,
        createdAt: r.createdAt.toISOString(),
        staffCount: r._count.staff,
        permissions: r.permissions.map(p => ({
          permission: p.permission,
          grantedAt: p.grantedAt.toISOString(),
          grantedBy: p.grantedBy,
        })),
      })),
    });
  } catch (error: any) {
    console.error("GET /api/platform/roles error:", error);
    return NextResponse.json({ error: error.message || "Unauthorized" }, { status: error.status || 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await requirePlatformRole(req, "super_admin");
    
    const body = await req.json();
    const { name, description, permissions } = body;
    
    if (!name) {
      return NextResponse.json({ error: "name is required" }, { status: 400 });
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
    
    // Check if role exists
    const existing = await prisma.platformRole.findUnique({ where: { name } });
    if (existing) {
      return NextResponse.json({ error: `Role ${name} already exists` }, { status: 409 });
    }
    
    // Create role
    const role = await prisma.platformRole.create({
      data: {
        name,
        description,
        isSystem: false,
        permissions: permissions ? {
          create: permissions.map((p: string) => ({
            permission: p,
            grantedBy: staff.id,
          })),
        } : undefined,
      },
      include: {
        permissions: true,
      },
    });
    
    // Log audit
    await prisma.platformAuditLog.create({
      data: {
        actorType: "staff",
        actorId: staff.id,
        actorName: staff.name || staff.email,
        action: "role_created",
        entityType: "PlatformRole",
        entityId: role.id,
        metadata: { name, description, permissions },
      },
    });
    
    return NextResponse.json({
      role: {
        id: role.id,
        name: role.name,
        description: role.description,
        isSystem: role.isSystem,
        createdAt: role.createdAt.toISOString(),
        permissions: role.permissions.map(p => ({
          permission: p.permission,
          grantedAt: p.grantedAt.toISOString(),
          grantedBy: p.grantedBy,
        })),
      },
    });
  } catch (error: any) {
    console.error("POST /api/platform/roles error:", error);
    return NextResponse.json({ error: error.message || "Internal error" }, { status: error.status || 500 });
  }
}