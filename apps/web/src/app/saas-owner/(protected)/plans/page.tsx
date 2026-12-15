"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, Table, Field, inputClass, ErrorText, Loading, Notice, StatusBadge } from "@/components/saas-owner/ui";

interface PlanRow {
  id: string;
  key: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  interval: string;
  maxUsers: number;
  maxContacts: number;
  maxLeads: number;
  maxAutomations: number;
  maxAiRequests: number;
  entitlements: Record<string, boolean>;
  features: string[];
  isActive: boolean;
  isCustom: boolean;
  sortOrder: number;
  _count: { tenants: number; subscriptions: number };
}

const EMPTY = {
  key: "",
  name: "",
  description: "",
  price: 0,
  currency: "USD",
  interval: "monthly",
  maxUsers: 5,
  maxContacts: 1000,
  maxLeads: 2000,
  maxAutomations: 5,
  maxAiRequests: 500,
  sortOrder: 50,
};

export default function PlansPage() {
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ ...EMPTY });
  const [drafts, setDrafts] = useState<Record<string, Partial<PlanRow>>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ plans: PlanRow[] }>("/api/saas-owner/plans");
      setPlans(data.plans);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load plans");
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
      await api("/api/saas-owner/plans", { method: "POST", body: JSON.stringify(form) });
      setNotice("Plan created.");
      setShowCreate(false);
      setForm({ ...EMPTY });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create plan");
    } finally {
      setBusy(null);
    }
  };

  const save = async (plan: PlanRow) => {
    const draft = drafts[plan.id] ?? {};
    setBusy(plan.id);
    try {
      await api(`/api/saas-owner/plans/${plan.id}`, { method: "PATCH", body: JSON.stringify(draft) });
      setNotice(`Plan “${plan.name}” updated. Existing subscriptions keep their terms until renewal.`);
      setDrafts((prev) => ({ ...prev, [plan.id]: {} }));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(null);
    }
  };

  const value = (plan: PlanRow, key: keyof PlanRow) => {
    const draft = drafts[plan.id] ?? {};
    return (draft[key] ?? plan[key]) as string | number;
  };

  const set = (plan: PlanRow, key: keyof PlanRow, v: unknown) =>
    setDrafts((prev) => ({ ...prev, [plan.id]: { ...(prev[plan.id] ?? {}), [key]: v } }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscription Plans"
        description="Prices, feature limits and entitlements are stored in the database. Nothing here is hardcoded; changes apply to new subscriptions and renewals."
        actions={
          <>
            <Button variant="outline" onClick={load} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</Button>
            <Button onClick={() => setShowCreate((v) => !v)}><Plus className="mr-2 h-4 w-4" /> New plan</Button>
          </>
        }
      />
      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}

      {showCreate && (
        <Card>
          <CardContent className="pt-6">
            <form onSubmit={create} className="grid gap-4 md:grid-cols-3">
              <Field label="Name"><input required className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
              <Field label="Key" hint="Lower-case identifier"><input required className={inputClass} value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} /></Field>
              <Field label="Interval">
                <select className={inputClass} value={form.interval} onChange={(e) => setForm({ ...form, interval: e.target.value })}>
                  <option value="monthly">Monthly</option><option value="yearly">Yearly</option>
                </select>
              </Field>
              <Field label="Price"><input type="number" min={0} step="0.01" className={inputClass} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} /></Field>
              <Field label="Currency"><input maxLength={3} className={inputClass} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })} /></Field>
              <Field label="Max users"><input type="number" min={1} className={inputClass} value={form.maxUsers} onChange={(e) => setForm({ ...form, maxUsers: Number(e.target.value) })} /></Field>
              <Field label="Max contacts"><input type="number" min={1} className={inputClass} value={form.maxContacts} onChange={(e) => setForm({ ...form, maxContacts: Number(e.target.value) })} /></Field>
              <Field label="Max leads"><input type="number" min={1} className={inputClass} value={form.maxLeads} onChange={(e) => setForm({ ...form, maxLeads: Number(e.target.value) })} /></Field>
              <Field label="Max automations"><input type="number" min={0} className={inputClass} value={form.maxAutomations} onChange={(e) => setForm({ ...form, maxAutomations: Number(e.target.value) })} /></Field>
              <Field label="Max AI requests / month"><input type="number" min={0} className={inputClass} value={form.maxAiRequests} onChange={(e) => setForm({ ...form, maxAiRequests: Number(e.target.value) })} /></Field>
              <Field label="Description" className="md:col-span-2"><input className={inputClass} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
              <div className="flex items-end gap-2 md:col-span-3">
                <Button type="submit" disabled={busy === "create"}>{busy === "create" ? "Creating…" : "Create plan"}</Button>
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
            <Table headers={["Plan", "Price", "Limits", "Entitlements", "Tenants", "Active", "Save"]} isEmpty={plans.length === 0}>
              {plans.map((plan) => (
                <tr key={plan.id} className="border-b border-input/60 align-top last:border-0">
                  <td className="px-2 py-3">
                    <p className="font-medium">{plan.name}</p>
                    <p className="text-xs text-muted-foreground">{plan.key} · {plan.interval}</p>
                    <input className={`${inputClass} mt-2 max-w-[220px]`} value={value(plan, "name") as string} onChange={(e) => set(plan, "name", e.target.value)} />
                  </td>
                  <td className="px-2 py-3">
                    <input type="number" min={0} step="0.01" className={`${inputClass} max-w-[100px]`} value={value(plan, "price") as number} onChange={(e) => set(plan, "price", Number(e.target.value))} />
                    <span className="ml-1 text-xs text-muted-foreground">{plan.currency}</span>
                  </td>
                  <td className="px-2 py-3">
                    <div className="grid grid-cols-2 gap-1 text-xs">
                      <label>Users <input type="number" min={1} className={`${inputClass} h-7 px-1 py-0`} value={value(plan, "maxUsers") as number} onChange={(e) => set(plan, "maxUsers", Number(e.target.value))} /></label>
                      <label>Contacts <input type="number" min={1} className={`${inputClass} h-7 px-1 py-0`} value={value(plan, "maxContacts") as number} onChange={(e) => set(plan, "maxContacts", Number(e.target.value))} /></label>
                      <label>Leads <input type="number" min={1} className={`${inputClass} h-7 px-1 py-0`} value={value(plan, "maxLeads") as number} onChange={(e) => set(plan, "maxLeads", Number(e.target.value))} /></label>
                      <label>Autos <input type="number" min={0} className={`${inputClass} h-7 px-1 py-0`} value={value(plan, "maxAutomations") as number} onChange={(e) => set(plan, "maxAutomations", Number(e.target.value))} /></label>
                      <label className="col-span-2">AI req/mo <input type="number" min={0} className={`${inputClass} h-7 px-1 py-0`} value={value(plan, "maxAiRequests") as number} onChange={(e) => set(plan, "maxAiRequests", Number(e.target.value))} /></label>
                    </div>
                  </td>
                  <td className="px-2 py-3 text-xs text-muted-foreground">
                    {Object.entries(plan.entitlements ?? {}).filter(([, on]) => on).map(([k]) => k).join(", ") || "—"}
                  </td>
                  <td className="px-2 py-3">{plan._count.tenants}</td>
                  <td className="px-2 py-3">
                    <button
                      type="button"
                      onClick={() => save({ ...plan, isActive: !plan.isActive } as PlanRow)}
                      className="text-xs"
                    >
                      <StatusBadge value={plan.isActive ? "active" : "inactive"} />
                    </button>
                  </td>
                  <td className="px-2 py-3">
                    <Button size="sm" disabled={busy === plan.id || Object.keys(drafts[plan.id] ?? {}).length === 0} onClick={() => save(plan)}>
                      <Save className="mr-1 h-3.5 w-3.5" /> Save
                    </Button>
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
