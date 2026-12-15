"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { api } from "@/lib/api-client";

export default function PlatformDashboardPage() {
  interface PlatformSections {
    verificationCodes: any[];
    clientIdHistory: any[];
    assistedAccess: any[];
    roles: any[];
    auditLogs: any[];
    clientCard: any[];
  }

  const [sections, setSections] = useState<PlatformSections>({
    verificationCodes: [],
    clientIdHistory: [],
    assistedAccess: [],
    roles: [],
    auditLogs: [],
    clientCard: [],
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api("/api/platform/verification-codes").then((data: any) => setSections(prev => ({ ...prev, verificationCodes: data }))),
      api("/api/platform/client-id-history").then((data: any) => setSections(prev => ({ ...prev, clientIdHistory: data }))),
      api("/api/platform/assisted-access").then((data: any) => setSections(prev => ({ ...prev, assistedAccess: data }))),
      api("/api/platform/roles").then((data: any) => setSections(prev => ({ ...prev, roles: data }))),
      api("/api/platform/audit").then((data: any) => setSections(prev => ({ ...prev, auditLogs: data }))),
    ]).then(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen p-6">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto my-4" />
        <p className="text-muted-foreground">Loading platform data...</p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
        {/* Verification Codes Section */}
        <div className="border rounded-lg p-4 shadow-sm hover:bg-accent/30 transition-colors">
          <h2 className="text-xl font-semibold text-foreground mb-3">Verification Codes</h2>
          <p className="text-sm text-muted-foreground">Total: {sections.verificationCodes.length}</p>
          <Link
            href="/platform/verification-codes"
            className="text-sm text-primary hover underline"
          >
            View all
          </Link>
        </div>

        {/* Client ID History Section */}
        <div className="border rounded-lg p-4 shadow-sm hover:bg-accent/30 transition-colors">
          <h2 className="text-xl font-semibold text-foreground mb-3">Client ID History</h2>
          <p className="text-sm text-muted-foreground">Total: {sections.clientIdHistory.length}</p>
          <Link
            href="/platform/client-id-history"
            className="text-sm text-primary hover underline"
          >
            View all
          </Link>
        </div>

        {/* Assisted Access Section */}
        <div className="border rounded-lg p-4 shadow-sm hover:bg-accent/30 transition-colors">
          <h2 className="text-xl font-semibold text-foreground mb-3">Assisted Access</h2>
          <p className="text-sm text-muted-foreground">Total: {sections.assistedAccess.length}</p>
          <Link
            href="/platform/assisted-access"
            className="text-sm text-primary hover underline"
          >
            View all
          </Link>
        </div>

        {/* Roles Section */}
        <div className="border rounded-lg p-4 shadow-sm hover:bg-accent/30 transition-colors">
          <h2 className="text-xl font-semibold text-foreground mb-3">Roles</h2>
          <p className="text-sm text-muted-foreground">Total: {sections.roles.length}</p>
          <Link
            href="/platform/roles"
            className="text-sm text-primary hover underline"
          >
            View all
          </Link>
        </div>

        {/* Audit Logs Section */}
        <div className="border rounded-lg p-4 shadow-sm hover:bg-accent/30 transition-colors">
          <h2 className="text-xl font-semibold text-foreground mb-3">Audit Logs</h2>
          <p className="text-sm text-muted-foreground">Total: {sections.auditLogs.length}</p>
          <Link
            href="/platform/audit-logs"
            className="text-sm text-primary hover underline"
          >
            View all
          </Link>
        </div>

        {/* Client Card Section */}
        <div className="border rounded-lg p-4 shadow-sm hover:bg-accent/30 transition-colors">
          <h2 className="text-xl font-semibold text-foreground mb-3">Recent Clients</h2>
          <p className="text-sm text-muted-foreground">Total: {sections.clientCard.length}</p>
          <Link
            href="/platform/clients"
            className="text-sm text-primary hover underline"
          >
            View all
          </Link>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-6">
        <Link
          href="/dashboard/team"
          className="inline-flex items-center rounded-lg border border-input bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-accent hover:text-primary-foreground transition-colors"
        >
          <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Manage Team
        </Link>
      </div>
    </div>
  );
}