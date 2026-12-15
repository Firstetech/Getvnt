"use client";
export const dynamic = 'force-dynamic';
import Link from "next/link";
import { useState, useEffect } from "react";
import { Shield, Users, Mail, Settings, Star, ShieldCheck, Plus, UserPlus } from "lucide-react";
import { api } from "@/lib/api-client";

interface TeamMember {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string;
  role: string;
  status: string;
  lastLoginAt: string | null;
  createdAt: string;
  _count: { ownedLeads: number; ownedDeals: number };
}

interface Invite {
  id: string;
  email: string;
  role: string;
  expiresAt: string;
  createdAt: string;
}

export default function TeamPage() {
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ users: TeamMember[]; invites: Invite[] }>("/api/team")
      .then((data) => {
        setTeamMembers(data.users);
        setInvites(data.invites || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const displayName = (m: TeamMember) =>
    [m.firstName, m.lastName].filter(Boolean).join(" ") || m.email;

  const getRoleLabel = (role: string) => {
    return role.replace("_", " ").split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  };

  const getStatusLabel = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "text-success";
      case "invited": return "text-warning";
      case "suspended": return "text-destructive";
      default: return "text-muted-foreground";
    }
  };

  const activeCount = teamMembers.filter((m) => m.status === "active").length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.05] max-w-3xl">
            Your{" "}
            <span className="bg-brand-gradient bg-clip-text text-transparent">Team.</span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mt-4">
            Manage your sales team and collaborators
          </p>
        </div>
        <Link href="/dashboard/team/new" className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-lg hover:-translate-y-1 px-6 py-2.5 shadow-sm">
          <UserPlus className="h-4 w-4 mr-2" />
          Invite Member
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-foreground">{teamMembers.length}</div>
          <p className="text-xs text-muted-foreground">Total Team Members</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-success">{activeCount}</div>
          <p className="text-xs text-muted-foreground">Active Users</p>
        </div>
        {invites.length > 0 && (
          <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
            <div className="text-2xl font-bold text-warning">{invites.length}</div>
            <p className="text-xs text-muted-foreground">Pending Invites</p>
          </div>
        )}
      </div>

      {/* Pending Invites */}
      {invites.length > 0 && (
        <div className="border border-input bg-card rounded-3xl shadow-sm">
          <div className="p-6 border-b border-input">
            <h2 className="text-lg font-semibold text-foreground">Pending Invites</h2>
            <p className="text-xs text-muted-foreground">Awaiting acceptance</p>
          </div>
          <div className="p-6">
            <div className="grid gap-3">
              {invites.map((invite) => (
                <div
                  key={invite.id}
                  className="flex items-center justify-between p-3 border border-input rounded-lg"
                >
                  <div>
                    <p className="font-medium text-foreground">{invite.email}</p>
                    <p className="text-xs text-muted-foreground">Role: {getRoleLabel(invite.role)}</p>
                    <p className="text-xs text-muted-foreground">
                      Expires: {new Date(invite.expiresAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="text-xs text-warning">Pending</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Team Members */}
      <div className="border border-input bg-card rounded-3xl shadow-sm">
        <div className="p-6 border-b border-input">
          <h2 className="text-lg font-semibold text-foreground">Team Members</h2>
          <p className="text-xs text-muted-foreground">Your sales team and collaborators</p>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
            </div>
          ) : teamMembers.length === 0 ? (
            <div className="text-center py-12">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold mb-2">No team members yet</h3>
              <p className="text-muted-foreground mb-4">
                Invite your first team member to get started
              </p>
              <Link
                href="/dashboard/team/new"
                className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2"
              >
                <Plus className="h-4 w-4 mr-2" />
                Invite First Member
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {teamMembers.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center gap-3 p-4 border border-input rounded-lg hover:bg-accent/30 transition-colors"
                >
                  <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center">
                    <Shield className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground">
                      {displayName(member)}
                    </h3>
                    <p className="text-sm text-muted-foreground">{getRoleLabel(member.role)}</p>
                    <p className="text-xs text-muted-foreground">{member.email}</p>
                    {member._count?.ownedLeads && (
                      <p className="text-xs text-muted-foreground">
                        {member._count.ownedLeads} leads | {member._count.ownedDeals} deals
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        member.status === "active"
                          ? "bg-success/15 text-success"
                          : "border border-input bg-background text-muted-foreground"
                      }`}
                    >
                      {getStatusLabel(member.status)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}