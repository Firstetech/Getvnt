"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api-client";
import Link from "next/link";

interface RolePermission {
  permission: string;
  grantedAt?: string;
  grantedBy?: string;
}

interface Role {
  id: string;
  name: string;
  description?: string;
  isSystem: boolean;
  createdAt: string;
  permissions: RolePermission[];
}

interface RoleWithStaffCount {
  id: string;
  name: string;
  description?: string;
  isSystem: boolean;
  createdAt: string;
  staffCount: number;
  permissions: RolePermission[];
}

export default function RoleTable() {
  const [roles, setRoles] = useState<RoleWithStaffCount[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadRoles() {
      try {
        const data = await api<{ roles: RoleWithStaffCount[] }>("/api/platform/roles");
        setRoles(data.roles);
      } catch (err) {
        console.error("Failed to load roles:", err);
      } finally {
        setLoading(false);
      }
    }
    loadRoles();
  }, []);

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto my-4" />
        <p className="text-muted-foreground">Loading roles...</p>
      </div>
    );
  }

  return (
    <div className="border rounded-lg p-6 shadow-sm">
      <h2 className="text-xl font-semibold text-foreground mb-4">
        Platform Roles
      </h2>

      {roles.length === 0 && (
        <p className="text-muted-foreground">
          No roles found. <Link href="/platform/roles/new" className="text-primary hover underline">Create a new role</Link>
        </p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full rounded-lg border border-input">
          <thead>
            <tr>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">
                Role Name
              </th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">
                Description
              </th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">
                Permissions
              </th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">
                Staff Count
              </th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">
                Created
              </th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {roles.map((role) => (
              <tr key={role.id} className="border-b transition-colors hover:bg-accent/30">
                <td className="p-3 font-medium text-primary">
                  {role.name}
                </td>
                <td className="p-3">
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {role.description || "No description"}
                  </p>
                </td>
                <td className="p-3">
                  {role.permissions.map((perm) => (
                    <span
                      key={perm.permission}
                      className={[
                        "capitalize",
                        "inline-flex items-center rounded px-2 py-1 text-xxs font-medium text-muted-gap-2",
                        perm.grantedAt ? "bg-primary/5 text-primary" : "bg-muted/5 text-muted-foreground",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      {perm.permission}
                    </span>
                  ))}
                </td>
                <td className="p-3">
                  <span className="text-sm text-muted-foreground">{role.staffCount} staff</span>
                </td>
                <td className="p-3">
                  <span className="text-sm">{new Date(role.createdAt).toLocaleDateString()}</span>
                </td>
                <td className="p-3">
                  <div className="flex gap-2">
                    <Link
                      href={`/platform/roles/${role.id}`}
                      className="text-xs text-primary hover underline"
                      aria-label="Edit role"
                    >
                      Manage
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
            {roles.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-muted-foreground">
                  <p>No roles found</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}