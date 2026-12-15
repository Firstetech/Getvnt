"use client";

import { useState, useEffect } from "react";
import { Plus, Search, Shield, Key, Loader2, MoreVertical, Edit, Trash2, UserCheck, Users, Save, X } from "lucide-react";
import { api } from "@/lib/api-client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const ALL_RESOURCES = [
  "leads",
  "contacts",
  "companies",
  "deals",
  "activities",
  "tasks",
  "emails",
  "campaigns",
  "automations",
  "reports",
  "settings",
  "team",
  "billing",
  "ai",
  "integrations",
] as const;

const ALL_ACTIONS = ["view", "create", "edit", "delete", "export", "manage"] as const;

type Resource = (typeof ALL_RESOURCES)[number];
type Action = (typeof ALL_ACTIONS)[number];

interface Role {
  id: string;
  tenantId: string;
  key: string;
  name: string;
  permissions: Record<Resource, Action[]>;
  isSystem: boolean;
  createdAt: string;
}

interface RoleFormData {
  key: string;
  name: string;
  permissions: Record<Resource, Action[]>;
}

export function RoleManager() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [formData, setFormData] = useState<RoleFormData>({
    key: "",
    name: "",
    permissions: ALL_RESOURCES.reduce((acc, resource) => {
      acc[resource] = [];
      return acc;
    }, {} as Record<Resource, Action[]>),
  });
  const [dialogLoading, setDialogLoading] = useState(false);
  const { toast } = useToast();

  const fetchRoles = async () => {
    try {
      const response = await api<{ roles: Role[] }>("/api/settings/roles");
      if (response?.roles) {
        setRoles(response.roles);
      }
    } catch (error) {
      console.error("Failed to fetch roles:", error);
      toast({ title: "Error", description: "Failed to load roles", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, []);

  const handleOpenDialog = (role?: Role) => {
    if (role) {
      setEditingRole(role);
      setFormData({
        key: role.key,
        name: role.name,
        permissions: role.permissions,
      });
    } else {
      setEditingRole(null);
      setFormData({
        key: "",
        name: "",
        permissions: ALL_RESOURCES.reduce((acc, resource) => {
          acc[resource] = [];
          return acc;
        }, {} as Record<Resource, Action[]>),
      });
    }
    setShowDialog(true);
  };

  const handleClose = () => {
    setShowDialog(false);
    setEditingRole(null);
    setFormData({
      key: "",
      name: "",
      permissions: ALL_RESOURCES.reduce((acc, resource) => {
        acc[resource] = [];
        return acc;
      }, {} as Record<Resource, Action[]>),
    });
  };

  const handlePermissionChange = (resource: Resource, action: Action, checked: boolean) => {
    setFormData((prev) => {
      const current = prev.permissions[resource] || [];
      const updated = checked
        ? [...current, action]
        : current.filter((a) => a !== action);
      return {
        ...prev,
        permissions: { ...prev.permissions, [resource]: updated },
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDialogLoading(true);
    try {
      if (editingRole) {
        await api(`/api/settings/roles/${editingRole.id}`, { method: "PUT", body: JSON.stringify(formData) });
        toast({ title: "Success", description: "Role updated successfully" });
      } else {
        await api("/api/settings/roles", { method: "POST", body: JSON.stringify(formData) });
        toast({ title: "Success", description: "Role created successfully" });
      }
      handleClose();
      fetchRoles();
    } catch (error: any) {
      toast({ title: "Error", description: error.response?.data?.error || "Failed to save role", variant: "destructive" });
    } finally {
      setDialogLoading(false);
    }
  };

  const handleDelete = async (role: Role) => {
    if (role.isSystem) {
      toast({ title: "Error", description: "System roles cannot be deleted", variant: "destructive" });
      return;
    }
    if (!confirm(`Are you sure you want to delete the role "${role.name}"?`)) return;
    try {
      await api(`/api/settings/roles/${role.id}`, { method: "DELETE" });
      toast({ title: "Success", description: "Role deleted successfully" });
      fetchRoles();
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to delete role", variant: "destructive" });
    }
  };

  const filteredRoles = roles.filter(
    (role) =>
      role.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      role.key.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Roles & Permissions</h1>
          <p className="text-muted-foreground mt-1">
            Manage custom roles and granular permissions for your team
          </p>
        </div>
        <Button onClick={() => handleOpenDialog()} className="gap-2">
          <Plus className="h-4 w-4" />
          Create Role
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <CardTitle className="text-lg">All Roles</CardTitle>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search roles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : filteredRoles.length === 0 ? (
            <div className="text-center py-12">
              <Users className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium mb-2">No roles found</h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery ? "Try adjusting your search" : "Create your first custom role"}
              </p>
              {!searchQuery && (
                <Button onClick={() => handleOpenDialog()} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create Role
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRoles.map((role) => (
                <div
                  key={role.id}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Shield className="h-5 w-5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium truncate">{role.name}</h4>
                        {role.isSystem && (
                          <Badge variant="secondary" className="text-xs">
                            System
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground truncate">
                        Key: {role.key}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>{Object.keys(role.permissions).length} resources</span>
                      <span>{new Date(role.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenDialog(role)}
                        disabled={role.isSystem}
                        className="h-8 w-8"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(role)}
                        disabled={role.isSystem}
                        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingRole ? "Edit Role" : "Create Custom Role"}
            </DialogTitle>
            <DialogDescription>
              {editingRole
                ? "Update the role name and permissions. The key cannot be changed."
                : "Define a custom role with specific permissions for your team members."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <DialogContent className="p-6 pb-0">
              <div className="space-y-6">
                {!editingRole && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="key">Key *</Label>
                      <Input
                        id="key"
                        value={formData.key}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            key: e.target.value.toLowerCase().replace(/\s+/g, "_"),
                          }))
                        }
                        placeholder="custom_role_key"
                        required
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Lowercase, underscores only. Used internally.
                      </p>
                    </div>
                    <div>
                      <Label htmlFor="name">Name *</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            name: e.target.value,
                          }))
                        }
                        placeholder="Custom Role Name"
                        required
                      />
                    </div>
                  </div>
                )}
                {editingRole && (
                  <div>
                    <Label htmlFor="name">Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      placeholder="Custom Role Name"
                      required
                    />
                  </div>
                )}

                <div>
                  <Label>Permissions</Label>
                  <p className="text-xs text-muted-foreground mb-4">
                    Configure granular permissions for each resource. "Manage" implies all actions.
                  </p>
                  <div className="space-y-4">
                    {ALL_RESOURCES.map((resource) => (
                      <div key={resource} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium capitalize">{resource}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="text-xs text-muted-foreground">Manage</label>
                            <input
                              type="checkbox"
                              checked={(formData.permissions[resource] || []).includes("manage")}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                const actions = checked ? ALL_ACTIONS : [];
                                setFormData((prev) => ({
                                  ...prev,
                                  permissions: { ...prev.permissions, [resource]: actions },
                                }));
                              }}
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-4 pl-6">
                          {ALL_ACTIONS.filter((a) => a !== "manage").map((action) => (
                            <label
                              key={action}
                              className="flex items-center gap-2 text-sm cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={(formData.permissions[resource] || []).includes(action)}
                                onChange={(e) =>
                                  handlePermissionChange(resource, action, e.target.checked)
                                }
                                disabled={(formData.permissions[resource] || []).includes("manage")}
                              />
                              <span
                                className={`capitalize ${
                                  (formData.permissions[resource] || []).includes("manage")
                                    ? "text-muted-foreground"
                                    : ""
                                }`}
                              >
                                {action.replace("_", " ")}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </DialogContent>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={dialogLoading}>
                {dialogLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    {editingRole ? "Update Role" : "Create Role"}
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}