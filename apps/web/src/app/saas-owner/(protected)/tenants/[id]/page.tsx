"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { RefreshCw, Plus, Shield, X, Check, Shield as ShieldIcon, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, StatusBadge, Table, ErrorText, Loading, Notice, Field, inputClass } from "@/components/saas-owner/ui";

interface Tenant {
  id: string;
  name: string;
  slug: string;
  status: string;
  planId?: string | null;
  createdAt: string;
  owner?: { id?: string | null; name?: string | null; email?: string | null } | null;
  _count: { users: number };
  role: string;
}

const TENANT_ROLES = ["admin", "user", "member", "viewer"];
const OWNER_ROLES = ["super_admin", "platform_admin", "support_admin", "billing_admin", "readonly"];

export default function TenantDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resolvedId, setResolvedId] = useState<string | null>(null);

  useEffect(() => {
    params.then((p) => setResolvedId(p.id));
  }, [params]);

  useEffect(() => {
    if (!resolvedId) return;
    api<Tenant>(`/api/saas-owner/tenants/${resolvedId}`)
      .then((data) => setTenant(data))
      .catch((e) => setError(e.message || "Failed to load tenant"))
      .finally(() => setLoading(false));
  }, [resolvedId]);

  const toggleStatus = async () => {
    if (!tenant) return;
    try {
      await api(`/api/saas-owner/tenants/${tenant.id}`, { method: "PATCH", body: JSON.stringify({ status: tenant.status === "active" ? "suspended" : "active" }) });
      setNotice(tenant.status === "active" ? "Tenant suspended." : "Tenant reactivated.");
      await router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed");
    }
  };

  if (loading) return <div className="p-6"><Loading /></div>;

  if (!tenant) return <div className="p-6">Tenant not found</div>;

  // Determine if this is a tenant user or platform owner user
  const isOwnerUser = !tenant.owner && OWNER_ROLES.includes(tenant.role as typeof OWNER_ROLES[number]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={tenant.name}
        description={`Slug: ${tenant.slug} · Status: ${tenant.status}`}
        actions={
          <>
            <Button variant="outline" onClick={() => window.location.reload()}>
              <RefreshCw className="mr-2 h-4 w-4" /> Refresh
            </Button>
            {tenant.status === "suspended" ? (
              <Button onClick={toggleStatus}>Reactivate tenant</Button>
            ) : (
              <Button variant="destructive" onClick={toggleStatus}>Suspend tenant</Button>
            )}
          </>
        }
      />

      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}

      <Card>
        <CardContent className="pt-6 space-y-4">
          <h3 className="text-lg font-medium mb-3">Account</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Name">
              <input className={inputClass} value={tenant.name ?? ""} onChange={(e) => setTenant({ ...tenant, name: e.target.value })} />
            </Field>
            <Field label="Slug">
              <input type="text" className={inputClass} value={tenant.slug ?? ""} onChange={(e) => setTenant({ ...tenant, slug: e.target.value })} placeholder="my-company" />
            </Field>
            <Field label="Email">
              <input type="email" className={inputClass} value={tenant.owner?.email ?? ""} onChange={(e) => setTenant({ ...tenant, owner: { ...tenant.owner, email: e.target.value } })} readOnly />
            </Field>
            <Field label="Status">
              <select className={inputClass} value={tenant.status} onChange={(e) => setTenant({ ...tenant, status: e.target.value })}>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>
            </Field>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6 space-y-4">
          <h3 className="text-lg font-medium mb-3">Members</h3>
          <p className="text-sm text-muted-foreground">Total users: {tenant._count.users}</p>
          <div className="mt-4">
            <Button onClick={() => router.push("/saas-owner/tenants/new")}>
              <Plus className="mr-2 h-4 w-4" /> Create new user
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}