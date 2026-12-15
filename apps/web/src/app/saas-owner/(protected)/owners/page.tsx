"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, StatusBadge, Table, Field, inputClass, ErrorText, Loading, Notice } from "@/components/saas-owner/ui";

interface OwnerRow {
  id: string;
  email: string;
  name: string;
  role: string;
  status: string;
  lastLoginAt: string | null;
  createdAt: string;
  _count?: { sessions: number };
}

const ROLES = ["super_admin", "platform_admin", "support_admin", "billing_admin", "readonly"];

export default function OwnersPage() {
  const [owners, setOwners] = useState<OwnerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [form, setForm] = useState({ email: "", name: "", password: "", role: "platform_admin" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ owners: OwnerRow[] }>("/api/saas-owner/owners");
      setOwners(data.owners);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load platform owners");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("create");
    try {
      await api("/api/saas-owner/owners", { method: "POST", body: JSON.stringify(form) });
      setNotice("Platform owner account created.");
      setShowCreate(false);
      setForm({ email: "", name: "", password: "", role: "platform_admin" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create owner");
    } finally {
      setBusy(null);
    }
  };

  const patch = async (id: string, body: Record<string, unknown>) => {
    setBusy(id);
    setError(null);
    try {
      await api(`/api/saas-owner/owners/${id}`, { method: "PATCH", body: JSON.stringify(body) });
      setNotice("Owner account updated.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(null);
    }
  };

  const remove = async (id: string) => {
    setBusy(id);
    try {
      await api(`/api/saas-owner/owners/${id}`, { method: "DELETE" });
      setNotice("Owner account deleted.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Owners"
        description="Platform staff accounts and their capabilities. Tenant administrators never have access to these routes."
        actions={
          <>
            <Button variant="outline" onClick={load} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</Button>
            <Button onClick={() => setShowCreate((v) => !v)}><Plus className="mr-2 h-4 w-4" /> New owner</Button>
          </>
        }
      />
      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}
      <Notice>
        Roles: super_admin (everything), platform_admin (everything except owner and security writes), billing_admin, support_admin, readonly.
        At least one active super administrator is always required.
      </Notice>

      {showCreate && (
        <Card>
          <CardContent className="pt-6">
            <form onSubmit={create} className="grid gap-4 md:grid-cols-2">
              <Field label="Email">
                <input required type="email" className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </Field>
              <Field label="Name">
                <input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
              <Field label="Password">
                <input required type="password" minLength={8} className={inputClass} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </Field>
              <Field label="Role">
                <select className={inputClass} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </Field>
              <div className="flex items-end gap-2">
                <Button type="submit" disabled={busy === "create"}>{busy === "create" ? "Creating…" : "Create owner"}</Button>
                <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <Loading />
          ) : (
            <Table headers={["Owner", "Role", "Status", "Sessions", "Last login", "Actions"]} isEmpty={owners.length === 0}>
              {owners.map((o) => (
                <tr key={o.id} className="border-b border-input/60 align-top last:border-0">
                  <td className="px-2 py-3">
                    <p className="font-medium">{o.name}</p>
                    <p className="text-xs text-muted-foreground">{o.email}</p>
                  </td>
                  <td className="px-2 py-3">
                    <select
                      className="rounded-md border border-input bg-background px-2 py-1 text-xs"
                      value={o.role}
                      disabled={busy === o.id}
                      onChange={(e) => patch(o.id, { role: e.target.value })}
                    >
                      {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </td>
                  <td className="px-2 py-3"><StatusBadge value={o.status} /></td>
                  <td className="px-2 py-3">{o._count?.sessions ?? 0}</td>
                  <td className="px-2 py-3 text-xs text-muted-foreground">{o.lastLoginAt ? new Date(o.lastLoginAt).toLocaleString() : "Never"}</td>
                  <td className="px-2 py-3">
                    <div className="flex gap-2">
                      {o.status === "suspended" ? (
                        <Button size="sm" variant="outline" disabled={busy === o.id} onClick={() => patch(o.id, { status: "active" })}>Reactivate</Button>
                      ) : (
                        <Button size="sm" variant="destructive" disabled={busy === o.id} onClick={() => patch(o.id, { status: "suspended" })}>Suspend</Button>
                      )}
                      <Button size="sm" variant="ghost" disabled={busy === o.id} onClick={() => remove(o.id)}>Delete</Button>
                    </div>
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
