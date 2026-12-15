"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, StatGrid, StatusBadge, Table, inputClass, ErrorText, Loading, Notice } from "@/components/saas-owner/ui";

interface UserRow {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  status: string;
  lastLoginAt: string | null;
  tenant: { id: string; name: string; slug: string; status: string } | null;
  _count: { sessions: number };
}

export default function UsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [totals, setTotals] = useState({ total: 0, active: 0, suspended: 0 });
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (status) params.set("status", status);
      const data = await api<{ users: UserRow[]; totals: typeof totals }>(`/api/saas-owner/users?${params}`);
      setUsers(data.users);
      setTotals(data.totals);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [q, status]);

  useEffect(() => {
    load();
  }, [load]);

  const patch = async (id: string, next: string) => {
    setBusy(id);
    setError(null);
    try {
      await api(`/api/saas-owner/users/${id}`, { method: "PATCH", body: JSON.stringify({ status: next }) });
      setNotice(next === "suspended" ? "User suspended and sessions revoked." : "User reactivated.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users & Access"
        description="Cross-tenant user directory. Tenant administrators retain their own role permissions; platform staff can only suspend or reactivate accounts here."
        actions={<Button variant="outline" onClick={load} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</Button>}
      />
      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}
      <StatGrid
        items={[
          { label: "Total users", value: totals.total },
          { label: "Active", value: totals.active },
          { label: "Suspended", value: totals.suspended },
          { label: "With sessions", value: users.filter((u) => u._count.sessions > 0).length },
        ]}
      />
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex flex-wrap gap-2">
            <input placeholder="Search email or name" className={`${inputClass} max-w-xs`} value={q} onChange={(e) => setQ(e.target.value)} />
            <select className={`${inputClass} max-w-[180px]`} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
          {loading ? (
            <Loading />
          ) : (
            <Table headers={["User", "Tenant", "Role", "Status", "Sessions", "Last login", "Actions"]} isEmpty={users.length === 0}>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-input/60 last:border-0">
                  <td className="px-2 py-3">
                    <p className="font-medium">{u.firstName} {u.lastName}</p>
                    <p className="text-xs text-muted-foreground">{u.email}</p>
                  </td>
                  <td className="px-2 py-3">
                    {u.tenant ? (
                      <Link href={`/saas-owner/tenants/${u.tenant.id}`} className="hover:text-primary">{u.tenant.name}</Link>
                    ) : "—"}
                  </td>
                  <td className="px-2 py-3 text-xs">{u.role}</td>
                  <td className="px-2 py-3"><StatusBadge value={u.status} /></td>
                  <td className="px-2 py-3">{u._count.sessions}</td>
                  <td className="px-2 py-3 text-xs text-muted-foreground">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : "Never"}</td>
                  <td className="px-2 py-3">
                    {u.status === "suspended" ? (
                      <Button size="sm" variant="outline" disabled={busy === u.id} onClick={() => patch(u.id, "active")}>Reactivate</Button>
                    ) : (
                      <Button size="sm" variant="destructive" disabled={busy === u.id} onClick={() => patch(u.id, "suspended")}>Suspend</Button>
                    )}
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
