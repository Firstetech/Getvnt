"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, User, MessageCircle, CheckCircle, Clock, UserCheck, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, StatusBadge, Table, ErrorText, Loading, Notice } from "@/components/saas-owner/ui";

interface SupportTicket {
  id: string;
  subject: string;
  status: string;
  priority: number;
  type: string;
  createdAt: string;
  updatedAt: string;
  tenant?: { id: string; name: string } | null;
  user?: { id: string; email: string; firstName?: string; lastName?: string } | null;
  assignee?: { id: string; name: string; role: string } | null;
  _count: { messages: number };
}

const PRIORITIES = [1, 2, 3, 4, 5];
const PRIORITY_LABELS: Record<number, string> = { 1: "Low", 2: "Normal", 3: "High", 4: "Urgent", 5: "Critical" };
const STATUSES = ["open", "in_progress", "awaiting_user", "resolved", "closed"];

export default function SupportPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [stats, setStats] = useState({ open: 0, inProgress: 0, resolved: 0, avgResponseTime: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ tickets: SupportTicket[]; stats: typeof stats }>("/api/saas-owner/support");
      setTickets(data.tickets);
      setStats(data.stats);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load support tickets");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const patch = async (id: string, body: Record<string, unknown>) => {
    setBusy(id);
    try {
      await api(`/api/saas-owner/support/${id}`, { method: "PATCH", body: JSON.stringify(body) });
      setNotice("Ticket updated.");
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
        title="Support Administration"
        description="Manage customer support tickets and agent assignments."
        actions={<Button variant="outline" onClick={load} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</Button>}
      />

      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Open tickets</p>
            <p className="text-2xl font-bold">{stats.open}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">In progress</p>
            <p className="text-2xl font-bold">{stats.inProgress}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Resolved today</p>
            <p className="text-2xl font-bold">{stats.resolved}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Avg response time</p>
            <p className="text-2xl font-bold">{stats.avgResponseTime}m</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <Loading />
          ) : (
            <Table
              headers={["Ticket", "Tenant", "Assignee", "Status", "Priority", "Updated", "Actions"]}
              isEmpty={tickets.length === 0}
            >
              {tickets.map((t) => (
                <tr key={t.id} className="border-b border-input/60 last:border-0">
                  <td className="px-2 py-3">
                    {t.tenant ? (
                      <Link href={`/saas-owner/tenants/${t.tenant.id}`} className="font-medium hover:text-primary">{t.subject}</Link>
                    ) : (
                      <p className="font-medium">{t.subject}</p>
                    )}
                  </td>
                  <td className="px-2 py-3">
                    {t.tenant ? <Link href={`/saas-owner/tenants/${t.tenant.id}`} className="text-sm hover:text-primary">{t.tenant.name}</Link> : "System"}
                  </td>
                  <td className="px-2 py-3">
                    {t.assignee ? (
                      <p className="text-sm">{t.assignee.name}</p>
                    ) : (
                      <span className="text-xs text-muted-foreground">Unassigned</span>
                    )}
                  </td>
                  <td className="px-2 py-3"><StatusBadge value={t.status} /></td>
                  <td className="px-2 py-3">
                    <span className="text-xs font-medium">{PRIORITY_LABELS[t.priority] ?? t.priority}</span>
                  </td>
                  <td className="px-2 py-3 text-xs text-muted-foreground">
                    {t.updatedAt ? new Date(t.updatedAt).toLocaleString() : new Date(t.createdAt).toLocaleString()}
                  </td>
                  <td className="px-2 py-3">
                    <Link href={`/saas-owner/support/${t.id}`}>
                      <Button size="sm">View</Button>
                    </Link>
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