"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Shield, Save, X, User, Mail, Shield as ShieldIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, Field, inputClass, ErrorText, Loading, Notice } from "@/components/saas-owner/ui";

interface User {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  status: string;
  createdAt: string;
  lastLoginAt: string | null;
  tenant?: { id: string; name: string; slug: string } | null;
  _count: { sessions: number };
}

const TENANT_ROLES = ["admin", "user", "member", "viewer"];
const OWNER_ROLES = ["super_admin", "platform_admin", "support_admin", "billing_admin", "readonly"];

export default function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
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
    api<User>(`/api/saas-owner/users/${resolvedId}`)
      .then((data) => setUser(data))
      .catch((e) => setError(e.message || "Failed to load user"))
      .finally(() => setLoading(false));
  }, [resolvedId]);

  const save = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await api(`/api/saas-owner/users/${user.id}`, { method: "PATCH", body: JSON.stringify(user) });
      setNotice("User updated.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async () => {
    if (!user) return;
    try {
      await api(`/api/saas-owner/users/${user.id}`, { method: "PATCH", body: JSON.stringify({ status: user.status === "suspended" ? "active" : "suspended" }) });
      setNotice(user.status === "suspended" ? "User reactivated." : "User suspended and all sessions revoked.");
      await router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed");
    }
  };

  if (loading) return <div className="p-6"><Loading /></div>;

  if (!user) return <div className="p-6">User not found</div>;

  // Determine if this is a tenant user or platform owner user
  const isOwnerUser = !user.tenant && OWNER_ROLES.includes(user.role as typeof OWNER_ROLES[number]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={user.firstName ? `${user.firstName} ${user.lastName}` : user.email}
        description={`Role: ${user.role} · Status: ${user.status}`}
        actions={
          <>
            <Button variant="outline" onClick={() => window.location.reload()}>
              <RefreshCw className="mr-2 h-4 w-4" /> Refresh
            </Button>
            {user.status === "suspended" ? (
              <Button onClick={toggleStatus}>Reactivate user</Button>
            ) : (
              <Button variant="destructive" onClick={toggleStatus}>Suspend user</Button>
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
            <Field label="First name">
              <input className={inputClass} value={user.firstName ?? ""} onChange={(e) => setUser({ ...user, firstName: e.target.value })} />
            </Field>
            <Field label="Last name">
              <input className={inputClass} value={user.lastName ?? ""} onChange={(e) => setUser({ ...user, lastName: e.target.value })} />
            </Field>
            <Field label="Email">
              <input type="email" className={inputClass} value={user.email} onChange={(e) => setUser({ ...user, email: e.target.value })} />
            </Field>
            <Field label="Status">
              <select className={inputClass} value={user.status} onChange={(e) => setUser({ ...user, status: e.target.value })}>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="pending">Pending</option>
              </select>
            </Field>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6 space-y-4">
          <h3 className="text-lg font-medium mb-3">Access</h3>
          <Field label="Role">
            <select className={inputClass} value={user.role} onChange={(e) => setUser({ ...user, role: e.target.value })}>
              {isOwnerUser ? OWNER_ROLES.map((r) => <option key={r} value={r}>{r.replace(/_/g, " ")}</option>) : TENANT_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </Field>
          <div className="text-sm text-muted-foreground">
            <p>Sessions active: {user._count.sessions}</p>
            <p>Last login: {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : "Never"}</p>
          </div>
        </CardContent>
      </Card>

      <Button onClick={save} disabled={saving}>
        <Save className="mr-2 h-4 w-4" /> Save changes
      </Button>
    </div>
  );
}