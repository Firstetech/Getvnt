"use client";
export const dynamic = 'force-dynamic';

import { UserManager } from "@/components/dashboard/UserManager";

export default function UsersPage() {
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Users</h1>
      <UserManager />
    </div>
  );
}
