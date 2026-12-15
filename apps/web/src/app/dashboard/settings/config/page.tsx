"use client";

import { useState, useEffect, useCallback } from "react";
import { ChevronRight, ChevronDown, Search, Save, RotateCcw, AlertTriangle } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/api-client";
import { useToast } from "@/hooks/use-toast";

const TENANT_CONFIG_CATEGORIES = [
  "general",
  "crm",
  "email",
  "notifications",
  "features",
  "integrations",
  "branding",
] as const;

type TenantConfigCategory = typeof TENANT_CONFIG_CATEGORIES[number];

interface TenantConfigField {
  key: string;
  category: string;
  value: unknown;
  isOverridden: boolean;
  defaultValue: unknown;
  description: string;
  editable: boolean;
  validationSchema?: Record<string, unknown>;
}

interface ResolvedTenantConfig {
  [category: string]: {
    [key: string]: TenantConfigField;
  };
}

async function getTenantConfig(): Promise<{ config: ResolvedTenantConfig }> {
  const response = await fetch("/api/tenant/config", {
    credentials: "same-origin",
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Failed to load configuration");
  return response.json();
}

async function updateTenantConfigData(category: string, key: string, value: unknown): Promise<{ success: string }> {
  const response = await fetch("/api/tenant/config", {
    method: "PATCH",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ [category]: { [key]: value } }),
  });
  if (!response.ok) throw new Error("Save failed");
  return response.json();
}

async function resetTenantConfig(key: string): Promise<{ success: string }> {
  const response = await fetch("/api/tenant/config", {
    method: "DELETE",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key }),
  });
  if (!response.ok) throw new Error("Reset failed");
  return response.json();
}

export default function TenantConfigPage() {
  const [activeCategory, setActiveCategory] = useState<TenantConfigCategory>("general");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSaving, setIsSaving] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [config, setConfig] = useState<ResolvedTenantConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const showToast = (options: { title: string; description?: string; variant?: "default" | "destructive" }) => {
    toast({
      title: options.title,
      description: options.description,
      variant: options.variant as "default" | "destructive",
    });
  };

  const fetchConfig = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getTenantConfig();
      setConfig(data.config);
    } catch (e) {
      setErrorMessage("Failed to load configuration");
      showToast({ title: "Error", description: "Failed to load configuration", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  const handleSave = async (category: string, key: string, value: unknown) => {
    setIsSaving(key);
    setSaveStatus("idle");
    try {
      const result = await updateTenantConfigData(category, key, value);
      setConfig(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          [category]: {
            ...prev[category],
            [key]: { ...prev[category][key], value, isOverridden: true },
          },
        };
      });
      setSaveStatus("success");
      showToast({ title: "Saved", description: `${key} updated successfully` });
    } catch (e) {
      setSaveStatus("error");
      showToast({ title: "Error", description: "Failed to save configuration", variant: "destructive" });
    } finally {
      setIsSaving(null);
    }
  };

  const handleReset = async (category: string, key: string) => {
    setIsSaving(key);
    try {
      await resetTenantConfig(key);
      setConfig(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          [category]: {
            ...prev[category],
            [key]: { ...prev[category][key], value: prev[category][key].defaultValue, isOverridden: false },
          },
        };
      });
      showToast({ title: "Reset", description: `${key} reset to default` });
    } catch (e) {
      showToast({ title: "Error", description: "Failed to reset configuration", variant: "destructive" });
    } finally {
      setIsSaving(null);
    }
  };

  const getCategoryConfig = (category: string) => {
    if (!config || !config[category]) return [];
    return Object.entries(config[category])
      .filter(([key]) => {
        if (!searchQuery) return true;
        return key.toLowerCase().includes(searchQuery.toLowerCase());
      })
      .map(([settingKey, setting]) => (setting as any) as { key: string; value: unknown; isOverridden: boolean; defaultValue: unknown; description: string; editable: boolean; validationSchema?: Record<string, unknown>; settingKey: string })
        .map(s => ({ ...s, settingKey: s.key })) as { key: string; value: unknown; isOverridden: boolean; defaultValue: unknown; description: string; editable: boolean; validationSchema?: Record<string, unknown>; settingKey: string }[];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Configuration</h1>
            <p className="text-muted-foreground">
              Manage your tenant-specific configuration settings. Override platform defaults where permitted.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search settings..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <Tabs value={activeCategory} onValueChange={setActiveCategory as (value: string) => void} className="space-y-4">
          <TabsList className="grid w-full grid-cols-7">
            {TENANT_CONFIG_CATEGORIES.map((category) => (
              <TabsTrigger key={category} value={category} className="capitalize">
                {category}
              </TabsTrigger>
            ))}
          </TabsList>

          {TENANT_CONFIG_CATEGORIES.map((category) => (
            <TabsContent key={category} value={category}>
              <Card>
                <CardHeader>
                  <CardTitle className="capitalize">{category} Configuration</CardTitle>
                  <CardDescription>
                    Configure {category} settings for your tenant. Overridden values are marked with a badge.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {getCategoryConfig(category).map((setting) => (
                      <div key={setting.settingKey} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 border rounded-lg">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <Label className="font-medium text-foreground capitalize">{setting.settingKey.replace(/([A-Z])/g, ' $1')}</Label>
                            {setting.isOverridden && <Badge variant="secondary" className="text-xs">Overridden</Badge>}
                            {!setting.editable && <Badge variant="outline" className="text-xs">Platform Only</Badge>}
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">{setting.description}</p>
                        </div>
                        <div className="flex items-center gap-4 sm:ml-4">
                          {setting.editable ? (
                            <>
                              {typeof setting.value === "boolean" ? (
                                <Switch
                                  checked={setting.value as boolean}
                                  onCheckedChange={(checked) => handleSave(category, setting.settingKey, checked)}
                                  disabled={isSaving === setting.settingKey}
                                />
                              ) : (
                                <Input
                                  value={String(setting.value ?? "")}
                                  onChange={(e) => handleSave(category, setting.settingKey, e.target.value)}
                                  disabled={isSaving === setting.settingKey}
                                  className="w-64"
                                />
                              )}
                              {setting.isOverridden && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleReset(category, setting.settingKey)}
                                  disabled={isSaving === setting.settingKey}
                                >
                                  <RotateCcw className="h-4 w-4" />
                                  Reset
                                </Button>
                              )}
                            </>
                          ) : (
                            <div className="text-muted-foreground text-sm">
                              <code>{String(setting.value)}</code>
                            </div>
                          )}
                          {isSaving === setting.settingKey && (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary" />
                          )}
                        </div>
                      </div>
                    ))}
                  {getCategoryConfig(category).length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      No settings found for this category.
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>

      {errorMessage && (
        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive">
          {errorMessage}
        </div>
      )}
    </div>
  );
}