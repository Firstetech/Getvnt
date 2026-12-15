"use client";

import { useState, useEffect } from "react";
import { Plus, Search, Mail, User, Shield, MoreVertical, Edit, Trash2, Send, Loader2, X } from "lucide-react";
import { api } from "@/lib/api-client";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface User {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  status: string;
  lastLoginAt: string | null;
  createdAt: string;
  _count?: {
    ownedLeads: number;
    ownedDeals: number;
  };
}

interface Invite {
  id: string;
  email: string;
  role: string;
  expiresAt: string;
  createdAt: string;
}

interface RolePermission {
  [resource: string]: string[];
}

const ROLE_OPTIONS = [
  { value: "owner", label: "Owner" },
  { value: "admin", label: "Admin" },
  { value: "manager", label: "Manager" },
  { value: "sales_rep", label: "Sales Rep" },
  { value: "support_rep", label: "Support Rep" },
];

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "invited", label: "Invited" },
  { value: "suspended", label: "Suspended" },
];

const ROLE_PERMISSIONS: RolePermission = {
  leads: ["read", "write", "delete", "manage"],
  contacts: ["read", "write", "delete", "manage"],
  companies: ["read", "write", "delete", "manage"],
  deals: ["read", "write", "delete", "manage"],
  pipelines: ["read", "write", "delete", "manage"],
  activities: ["read", "write", "delete", "manage"],
  tasks: ["read", "write", "delete", "manage"],
  automations: ["read", "write", "delete", "manage"],
  conversations: ["read", "write", "delete", "manage"],
  analytics: ["read", "write", "delete", "manage"],
  integrations: ["read", "write", "delete", "manage"],
  team: ["read", "write", "delete", "manage"],
  settings: ["read", "write", "delete", "manage"],
  ai: ["read", "write", "delete", "manage"],
  billing: ["read", "write", "delete", "manage"],
};

export function UserManager() {
  const [users, setUsers] = useState<User[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [rolePermissions] = useState<RolePermission>(ROLE_PERMISSIONS);

  // Form state
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [inviteFormData, setInviteFormData] = useState({
    email: "",
    role: "sales_rep",
  });
  const [userFormData, setUserFormData] = useState({
    firstName: "",
    lastName: "",
    role: "sales_rep",
    status: "active",
  });
  const [formLoading, setFormLoading] = useState(false);
  const [inviteLoading, setInviteLoading] = useState(false);

  const fetchData = async () => {
    try {
      const data = await api<{ users: User[]; invites: Invite[]; rolePermissions: RolePermission }>("/api/team");
      setUsers(data.users || []);
      setInvites(data.invites || []);
    } catch (error) {
      console.error("Failed to fetch team data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteLoading(true);
    try {
      await api("/api/team/invite", {
        method: "POST",
        body: JSON.stringify(inviteFormData),
      });
      fetchData();
      closeInviteForm();
    } catch (error) {
      console.error("Failed to send invite:", error);
    } finally {
      setInviteLoading(false);
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setFormLoading(true);
    try {
      await api(`/api/team/${editingUser.id}`, {
        method: "PATCH",
        body: JSON.stringify(userFormData),
      });
      fetchData();
      closeUserForm();
    } catch (error) {
      console.error("Failed to update user:", error);
    } finally {
      setFormLoading(false);
    }
  };

  const handleResendInvite = async (inviteId: string) => {
    try {
      await api(`/api/team/invite/${inviteId}/resend`, { method: "POST" });
      fetchData();
    } catch (error) {
      console.error("Failed to resend invite:", error);
    }
  };

  const handleCancelInvite = async (inviteId: string) => {
    if (!confirm("Are you sure you want to cancel this invite?")) return;
    try {
      await api(`/api/team/invite/${inviteId}`, { method: "DELETE" });
      fetchData();
    } catch (error) {
      console.error("Failed to cancel invite:", error);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm("Are you sure you want to remove this user? This action cannot be undone.")) return;
    try {
      await api(`/api/team/${userId}`, { method: "DELETE" });
      fetchData();
    } catch (error) {
      console.error("Failed to delete user:", error);
    }
  };

  const openInviteForm = () => {
    setInviteFormData({ email: "", role: "sales_rep" });
    setIsInviteOpen(true);
  };

  const closeInviteForm = () => {
    setIsInviteOpen(false);
  };

  const openUserForm = (user: User) => {
    setEditingUser(user);
    setUserFormData({
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      role: user.role,
      status: user.status,
    });
  };

  const closeUserForm = () => {
    setEditingUser(null);
  };

  const filteredUsers = users.filter((user) =>
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    `${user.firstName} ${user.lastName}`.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getRoleBadge = (role: string) => {
    const colors: Record<string, "default" | "secondary" | "destructive" | "outline" | "success"> = {
      owner: "destructive",
      admin: "default",
      manager: "success",
      sales_rep: "secondary",
      support_rep: "outline",
    };
    return <Badge variant={colors[role] || "outline"}>{role.replace("_", " ")}</Badge>;
  };

  const getStatusBadge = (status: string) => {
    const colors: Record<string, "default" | "secondary" | "destructive" | "outline" | "success"> = {
      active: "success",
      invited: "secondary",
      suspended: "destructive",
    };
    return <Badge variant={colors[status] || "outline"}>{status}</Badge>;
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "Never";
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.05] max-w-3xl">
            Your Team{" "}
            <span className="bg-brand-gradient bg-clip-text text-transparent">
              Members.
            </span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mt-4">
            Manage team members, roles, and permissions
          </p>
        </div>
        <Button onClick={openInviteForm} className="gap-2">
          <Plus className="h-4 w-4" />
          Invite Member
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-6">
            <div className="text-3xl font-bold text-foreground">{users.filter(u => u.status === "active").length}</div>
            <p className="text-xs text-muted-foreground">Active Members</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-3xl font-bold text-foreground">{users.filter(u => u.status === "invited").length}</div>
            <p className="text-xs text-muted-foreground">Pending Invites</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-3xl font-bold text-foreground">{invites.length}</div>
            <p className="text-xs text-muted-foreground">Total Invites Sent</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-3xl font-bold text-foreground">{users.length}</div>
            <p className="text-xs text-muted-foreground">Total Team Size</p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="flex gap-4">
        <Input
          placeholder="Search team members..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-md"
        />
      </div>

      {/* Team Members Table */}
      <Card>
        <CardHeader>
          <CardTitle>Team Members</CardTitle>
          <CardDescription>Manage roles, permissions, and status</CardDescription>
        </CardHeader>
        <CardContent>
          {filteredUsers.length === 0 ? (
            <div className="text-center py-12">
              <User className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">No team members found</h3>
              <p className="text-muted-foreground mb-4">
                {searchTerm ? "Try adjusting your search" : "Invite your first team member to get started"}
              </p>
              {!searchTerm && (
                <Button onClick={openInviteForm} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Invite Member
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b text-left text-sm text-muted-foreground">
                    <th className="pb-3 font-medium">Member</th>
                    <th className="pb-3 font-medium">Role</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium">Leads</th>
                    <th className="pb-3 font-medium">Deals</th>
                    <th className="pb-3 font-medium">Last Active</th>
                    <th className="pb-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="border-b last:border-0 hover:bg-muted/50">
                      <td className="py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <User className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <div className="font-medium">{user.firstName} {user.lastName}</div>
                            <div className="text-sm text-muted-foreground">{user.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4">{getRoleBadge(user.role)}</td>
                      <td className="py-4">{getStatusBadge(user.status)}</td>
                      <td className="py-4 text-sm">{user._count?.ownedLeads || 0}</td>
                      <td className="py-4 text-sm">{user._count?.ownedDeals || 0}</td>
                      <td className="py-4 text-sm text-muted-foreground">{formatDate(user.lastLoginAt)}</td>
                      <td className="py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="ghost" size="icon" onClick={() => openUserForm(user)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDeleteUser(user.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pending Invites */}
      {invites.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Pending Invites</CardTitle>
            <CardDescription>Invites awaiting acceptance</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {invites.map((invite) => (
                <div key={invite.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center">
                      <Mail className="h-5 w-5 text-secondary" />
                    </div>
                    <div>
                      <div className="font-medium">{invite.email}</div>
                      <div className="text-sm text-muted-foreground">Role: {invite.role.replace("_", " ")}</div>
                      <div className="text-xs text-muted-foreground">Expires: {formatDate(invite.expiresAt)}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleResendInvite(invite.id)}>
                      <Send className="h-4 w-4 mr-1" />
                      Resend
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleCancelInvite(invite.id)}>
                      <X className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Invite Dialog */}
      <Dialog open={isInviteOpen} onOpenChange={setIsInviteOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Invite Team Member</DialogTitle>
            <DialogDescription>Send an invitation email to add a new member to your team</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleInvite}>
            <DialogContent className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  value={inviteFormData.email}
                  onChange={(e) => setInviteFormData({ ...inviteFormData, email: e.target.value })}
                  placeholder="colleague@company.com"
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="role">Role *</Label>
                <Select value={inviteFormData.role} onValueChange={(v) => setInviteFormData({ ...inviteFormData, role: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLE_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </DialogContent>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeInviteForm}>
                Cancel
              </Button>
              <Button type="submit" disabled={inviteLoading}>
                {inviteLoading ? "Sending..." : "Send Invite"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={!!editingUser} onOpenChange={(open) => !open && closeUserForm()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Team Member</DialogTitle>
            <DialogDescription>Update role, status, and profile information</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateUser}>
            <DialogContent className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    value={userFormData.firstName}
                    onChange={(e) => setUserFormData({ ...userFormData, firstName: e.target.value })}
                    placeholder="John"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    value={userFormData.lastName}
                    onChange={(e) => setUserFormData({ ...userFormData, lastName: e.target.value })}
                    placeholder="Doe"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="role">Role *</Label>
                  <Select value={userFormData.role} onValueChange={(v) => setUserFormData({ ...userFormData, role: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLE_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="status">Status *</Label>
                  <Select value={userFormData.status} onValueChange={(v) => setUserFormData({ ...userFormData, status: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </DialogContent>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeUserForm}>
                Cancel
              </Button>
              <Button type="submit" disabled={formLoading}>
                {formLoading ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}