"use client";
export const dynamic = 'force-dynamic';

import { RoleManager } from "@/components/dashboard/RoleManager";

export default function RolesPage() {
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Roles</h1>
      <RoleManager />
    </div>
  );
}