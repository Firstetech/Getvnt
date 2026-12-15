"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, Download, Upload, Calendar, Shield, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, StatusBadge, Table, ErrorText, Loading, Notice } from "@/components/saas-owner/ui";

interface BackupJob {
  id: string;
  name: string;
  status: string;
  type: string;
  size: number;
  createdAt: string;
  completedAt: string | null;
  error?: string | null;
  startedAt: string | null;
}

const formatSize = (bytes: number) => {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

export default function BackupsPage() {
  const [backups, setBackups] = useState<BackupJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ backups: BackupJob[] }>("/api/saas-owner/backups");
      setBackups(data.backups);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load backups");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const create = async () => {
    setBusy("create");
    try {
      await api("/api/saas-owner/backups", { method: "POST", body: JSON.stringify({ type: "full" }) });
      setNotice("Backup started.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Backup creation failed");
    } finally {
      setBusy(null);
    }
  };

  const restore = async (id: string) => {
    setBusy(id);
    try {
      await api(`/api/saas-owner/backups/${id}/restore`, { method: "POST" });
      setNotice("Restore started.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Restore failed");
    } finally {
      setBusy(null);
    }
  };

  const download = async (id: string) => {
    setBusy(id);
    try {
      const response = await fetch(`/api/saas-owner/backups/${id}/download`);
      if (response.ok) {
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `backup-${id}.db`;
        a.click();
        URL.revokeObjectURL(url);
        setNotice("Download complete.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed");
    } finally {
      setBusy(null);
    }
  };

  const complete = backups.filter((b) => b.status === "completed").length;
  const totalSize = backups.reduce((sum, b) => sum + (b.size ?? 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Backup & Recovery"
        description="Manage database backups for platform and tenant data."
        actions={
          <>
            <Button variant="outline" onClick={load} disabled={loading}>
              <RefreshCw className="mr-2 h-4 w-4" /> Refresh
            </Button>
            <Button onClick={create} disabled={busy === "create"}>
              <Upload className="mr-2 h-4 w-4" /> New backup
            </Button>
          </>
        }
      />

      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total backups</p>
            <p className="text-2xl font-bold">{backups.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Storage used</p>
            <p className="text-2xl font-bold">{formatSize(totalSize)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Completed</p>
            <p className="text-2xl font-bold">{complete}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <Loading />
          ) : (
            <Table
              headers={["Name", "Type", "Status", "Size", "Created", "Actions"]}
              isEmpty={backups.length === 0}
            >
              {backups.map((b) => (
                <tr key={b.id} className="border-b border-input/60 last:border-0">
                  <td className="px-2 py-3 font-medium">{b.name}</td>
                  <td className="px-2 py-3 text-xs">{b.type}</td>
                  <td className="px-2 py-3"><StatusBadge value={b.status} /></td>
                  <td className="px-2 py-3 text-xs text-muted-foreground">{formatSize(b.size ?? 0)}</td>
                  <td className="px-2 py-3 text-xs text-muted-foreground">{new Date(b.createdAt).toLocaleString()}</td>
                  <td className="px-2 py-3">
                    {b.status === "completed" && (
                      <>
                        <Link href={`/saas-owner/backups/${b.id}`}>
                          <Button size="sm" variant="ghost">
                            <Calendar className="h-4 w-4" />
                          </Button>
                        </Link>
                        <Button size="sm" variant="ghost" onClick={() => download(b.id)} disabled={busy === b.id}>
                          <Download className="h-4 w-4" />
                        </Button>
                      </>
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