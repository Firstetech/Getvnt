"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, StatGrid, StatusBadge, Table, Field, inputClass, ErrorText, Loading, Notice } from "@/components/saas-owner/ui";

interface TenantRow {
  id: string;
  name: string;
  slug: string;
  email: string;
  status: string;
  isDemo: boolean;
  createdAt: string;
  plan: { id: string; name: string; price: number } | null;
  counts: { users: number; leads: number; contacts: number; deals: number; automations: number };
}

interface PlanRow {
  id: string;
  name: string;
  key: string;
}

export default function TenantsPage() {
  const [tenants, setTenants] = useState<TenantRow[]>([]);
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", email: "", password: "", planKey: "starter", contactName: "" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (status) params.set("status", status);
      const data = await api<{ tenants: TenantRow[] }>(`/api/saas-owner/tenants?${params}`);
      setTenants(data.tenants);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tenants");
    } finally {
      setLoading(false);
    }
  }, [q, status]);

  useEffect(() => {
    api<{ plans: PlanRow[] }>("/api/saas-owner/plans")
      .then((d) => setPlans(d.plans))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("create");
    try {
      await api("/api/saas-owner/tenants", { method: "POST", body: JSON.stringify(form) });
      setNotice(`Tenant “${form.name}” created.`);
      setShowCreate(false);
      setForm({ name: "", email: "", password: "", planKey: plans[0]?.key ?? "starter", contactName: "" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create tenant");
    } finally {
      setBusy(null);
    }
  };

  const patch = async (id: string, body: Record<string, unknown>) => {
    setBusy(id);
    setError(null);
    try {
      await api(`/api/saas-owner/tenants/${id}`, { method: "PATCH", body: JSON.stringify(body) });
      setNotice("Tenant updated.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(null);
    }
  };

  const stats = {
    total: tenants.length,
    active: tenants.filter((t) => t.status === "active").length,
    suspended: tenants.filter((t) => t.status === "suspended").length,
    trial: tenants.filter((t) => t.status === "trial").length,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tenants & Companies"
        description="Every workspace on the platform. Suspending a tenant revokes its users’ sessions immediately and blocks access."
        actions={
          <>
            <Button variant="outline" onClick={load} disabled={loading}>
              <RefreshCw className="mr-2 h-4 w-4" /> Refresh
            </Button>
            <Button onClick={() => setShowCreate((v) => !v)}>
              <Plus className="mr-2 h-4 w-4" /> New tenant
            </Button>
          </>
        }
      />

      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}

      <StatGrid
        items={[
          { label: "Tenants", value: stats.total },
          { label: "Active", value: stats.active },
          { label: "Trial", value: stats.trial },
          { label: "Suspended", value: stats.suspended },
        ]}
      />

      {showCreate && (
        <Card>
          <CardContent className="pt-6">
            <form onSubmit={create} className="grid gap-4 md:grid-cols-2">
              <Field label="Workspace name">
                <input required minLength={2} className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
              <Field label="Owner email">
                <input required type="email" className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </Field>
              <Field label="Owner name">
                <input className={inputClass} value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} />
              </Field>
              <Field label="Temporary password" hint="Must satisfy the platform password policy.">
                <input required type="password" minLength={8} className={inputClass} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </Field>
              <Field label="Plan">
                <select className={inputClass} value={form.planKey} onChange={(e) => setForm({ ...form, planKey: e.target.value })}>
                  {plans.map((p) => (
                    <option key={p.id} value={p.key}>{p.name}</option>
                  ))}
                </select>
              </Field>
              <div className="flex items-end gap-2">
                <Button type="submit" disabled={busy === "create"}>{busy === "create" ? "Creating…" : "Create tenant"}</Button>
                <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex flex-wrap gap-2">
            <input placeholder="Search name, slug or email" className={`${inputClass} max-w-xs`} value={q} onChange={(e) => setQ(e.target.value)} />
            <select className={`${inputClass} max-w-[180px]`} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="trial">Trial</option>
              <option value="suspended">Suspended</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          {loading ? (
            <Loading />
          ) : (
            <Table headers={["Tenant", "Plan", "Status", "Users", "Records", "Created", "Actions"]} isEmpty={tenants.length === 0}>
              {tenants.map((t) => (
                <tr key={t.id} className="border-b border-input/60 align-top last:border-0">
                  <td className="px-2 py-3">
                    <Link href={`/saas-owner/tenants/${t.id}`} className="font-medium hover:text-primary">{t.name}</Link>
                    <p className="text-xs text-muted-foreground">{t.slug} · {t.email}</p>
                  </td>
                  <td className="px-2 py-3">{t.plan?.name ?? "—"}</td>
                  <td className="px-2 py-3"><StatusBadge value={t.status} /></td>
                  <td className="px-2 py-3">{t.counts.users}</td>
                  <td className="px-2 py-3 text-xs text-muted-foreground">
                    {t.counts.leads} leads · {t.counts.contacts} contacts · {t.counts.deals} deals
                  </td>
                  <td className="px-2 py-3 text-xs text-muted-foreground">{new Date(t.createdAt).toLocaleDateString()}</td>
                  <td className="px-2 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        className="rounded-md border border-input bg-background px-2 py-1 text-xs"
                        value={t.plan?.id ?? ""}
                        disabled={busy === t.id}
                        onChange={(e) => patch(t.id, { planId: e.target.value })}
                      >
                        <option value="">Change plan…</option>
                        {plans.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                      {t.status === "suspended" ? (
                        <Button size="sm" variant="outline" disabled={busy === t.id} onClick={() => patch(t.id, { status: "active" })}>Reactivate</Button>
                      ) : (
                        <Button size="sm" variant="destructive" disabled={busy === t.id} onClick={() => patch(t.id, { status: "suspended" })}>Suspend</Button>
                      )}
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
