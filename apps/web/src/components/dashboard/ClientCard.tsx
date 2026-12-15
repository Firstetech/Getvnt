"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api-client";
import Link from "next/link";

interface ClientCardData {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  status: "active" | "trial" | "suspended" | "inactive";
  plan: {
    id: string;
    name: string;
    price: number;
  } | null;
  createdAt: string;
  lastLoginAt: string | null;
  contactCount: number;
}

export default function ClientCard({ clientId }: { clientId: string }) {
  const [client, setClient] = useState<ClientCardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchClient() {
      try {
        const data = await api<{ client: ClientCardData }>(
          `/api/platform/client-id-history/${clientId}`
        );
        setClient(data.client);
      } catch (err) {
        setError("Failed to load client data");
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchClient();
  }, [clientId]);

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto my-4" />
        <p className="text-muted-foreground">Loading client details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-error/5 border border-error rounded-lg">
        <p className="text-error">{error}</p>
      </div>
    );
  }

  if (!client) {
    return <p className="text-muted-foreground">No client found</p>;
  }

  return (
    <div className="border rounded-lg p-6 shadow-sm bg-card">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-semibold text-foreground">
            {client.name}
          </h2>
          <p className="text-sm text-muted-foreground">GV Client ID: {clientId}</p>
        </div>
        <span className={`inline-flex items-center rounded px-2 py-1 text-xs font-medium ${
          client.status === "active" ? "bg-success/15 text-success" :
          client.status === "trial" ? "bg-info/15 text-info" :
          client.status === "suspended" ? "bg-warning/15 text-warning" :
          "bg-error/15 text-error"
        }`}>
          {client.status}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div>
          <p className="text-xs text-muted-foreground">Email</p>
          <p className="font-medium text-foreground">{client.email}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Plan</p>
          {client.plan && (
            <p className="font-medium text-foreground">
              {client.plan.name} - {client.plan.price ? `$${client.plan.price.toLocaleString()}/month` : "Custom"}
            </p>
          )}
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Member Since</p>
          <p className="font-medium text-foreground">
            {new Date(client.createdAt).toLocaleDateString()}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Last Login</p>
          <p className="font-medium text-foreground">
            {client.lastLoginAt ? new Date(client.lastLoginAt).toLocaleString() : "Never"}
          </p>
        </div>
      </div>

      <div className="border-t border-input pt-6">
        <p className="text-xs text-muted-foreground">Activity</p>
        <p className="font-medium text-foreground">{client.contactCount} contacts</p>
      </div>
    </div>
  );
}