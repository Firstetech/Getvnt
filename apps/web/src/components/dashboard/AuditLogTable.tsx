"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api-client";
import Link from "next/link";

interface AuditLogEntry {
  id: string;
  actorType: "owner" | "staff" | "client";
  actorName: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export default function AuditLogTable() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadLogs() {
      try {
        const data = await api<{ logs: AuditLogEntry[] }>("/api/platform/audit");
        setLogs(data.logs.reverse()); // Most recent first
      } catch (err) {
        console.error("Failed to load audit logs:", err);
      } finally {
        setLoading(false);
      }
    }
    loadLogs();
  }, []);

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto my-4" />
        <p className="text-muted-foreground">Loading audit logs...</p>
      </div>
    );
  }

  return (
    <div className="border rounded-lg p-6 shadow-sm">
      <h2 className="text-xl font-semibold text-foreground mb-4">
        Audit Log
      </h2>

      {logs.length === 0 && (
        <p className="text-muted-foreground">
          No audit log entries found
        </p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full rounded-lg border border-input">
          <thead>
            <tr>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">
                Actor
              </th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">
                Action
              </th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">
                Entity
              </th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">
                Entity ID
              </th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">
                Metadata
              </th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">
                Created At
              </th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className="border-b transition-colors hover:bg-accent/30">
                <td className="p-3">
                  <span className="text-sm font-medium text-foreground">
                    {log.actorName}
                  </span>
                  <p className="text-xs text-muted-foreground">
                    ({log.actorType})
                  </p>
                </td>
                <td className="p-3">
                  <span className={`inline-flex items-center rounded px-2 py-1 text-xxs font-medium ${
                    log.action.includes("created") ? "bg-primary/5 text-primary" :
                    log.action.includes("updated") ? "bg-success/5 text-success" :
                    log.action.includes("deleted") ? "bg-error/5 text-error" :
                    log.action.includes("login") ? "bg-info/5 text-info" :
                    "bg-muted/5 text-muted-foreground"
                  }`}>
                    {log.action}
                  </span>
                </td>
                <td className="p-3">
                  <span className="text-sm text-foreground">{log.entityType}</span>
                </td>
                <td className="p-3">
                  <span className="text-sm text-muted-foreground">{log.entityId}</span>
                </td>
                <td className="p-3">
                  {log.metadata && Object.keys(log.metadata).length > 0 ? (
                    <pre className="text-xs text-muted-foreground break-all">
                      {JSON.stringify(log.metadata, null, 2)}
                    </pre>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </td>
                <td className="p-3">
                  <span className="text-sm">{new Date(log.createdAt).toLocaleString()}</span>
                </td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-muted-foreground">
                  <p>No audit log entries</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}