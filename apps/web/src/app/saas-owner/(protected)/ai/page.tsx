"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, Plus, Shield, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, StatusBadge, Table, Field, inputClass, ErrorText, Loading, Notice } from "@/components/saas-owner/ui";

interface AiProvider {
  id: string;
  provider: string;
  label: string;
  model: string;
  isActive: boolean;
  isDefault: boolean;
  lastTestStatus: string | null;
  hasApiKey: boolean;
  maxTokens: number;
  temperature: number;
}

interface AiUsage {
  period: string;
  requests: number;
  tokens: number;
  cost: number;
  tenantId: string;
}

interface AiData {
  providers: AiProvider[];
  usage: AiUsage[];
  totals: {
    period: string;
    requests: number;
    tokens: number;
    cost: number;
    tenantsUsingAi: number;
  };
  config: Record<string, unknown>;
  secretsConfigured: boolean;
}

const PROVIDERS = [
  { value: "openai_compatible", label: "OpenAI Compatible" },
  { value: "anthropic", label: "Anthropic Claude" },
  { value: "google", label: "Google Gemini" },
  { value: "azure_openai", label: "Azure OpenAI" },
];

export default function AiPage() {
  const [data, setData] = useState<AiData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [form, setForm] = useState({
    provider: "openai_compatible",
    label: "",
    model: "gpt-4",
    baseUrl: "",
    apiKey: "",
    maxTokens: 1024,
    temperature: 0.7,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<AiData>("/api/saas-owner/ai");
      setData(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load AI settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("create");
    try {
      await api("/api/saas-owner/ai/providers", { method: "POST", body: JSON.stringify(form) });
      setNotice("AI provider added.");
      setShowCreate(false);
      setForm({
        provider: "openai_compatible",
        label: "",
        model: "gpt-4",
        baseUrl: "",
        apiKey: "",
        maxTokens: 1024,
        temperature: 0.7,
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create provider");
    } finally {
      setBusy(null);
    }
  };

  const patchProvider = async (id: string, body: Record<string, unknown>) => {
    setBusy(id);
    try {
      await api(`/api/saas-owner/ai/providers/${id}`, { method: "PATCH", body: JSON.stringify(body) });
      setNotice("Provider updated.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(null);
    }
  };

  const toggleProvider = async (id: string, active: boolean) => {
    await patchProvider(id, { isActive: active });
  };

  if (loading) return <div className="p-6">Loading AI settings...</div>;

  const stats = data?.totals ?? { period: "—", requests: 0, tokens: 0, cost: 0, tenantsUsingAi: 0 };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Providers"
        description="Configure AI providers and monitor usage across the platform."
        actions={
          <>
            <Button variant="outline" onClick={load} disabled={loading}>
              <RefreshCw className="mr-2 h-4 w-4" /> Refresh
            </Button>
            <Button onClick={() => setShowCreate((v) => !v)}>
              <Plus className="mr-2 h-4 w-4" /> New provider
            </Button>
          </>
        }
      />

      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}

      {!data?.secretsConfigured && (
        <Notice tone="warning">
          No AI API keys configured. Providers will work in demo mode until keys are added.
        </Notice>
      )}

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total requests (period)</p>
            <p className="text-2xl font-bold">{stats.requests.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Tokens consumed</p>
            <p className="text-2xl font-bold">{stats.tokens.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Estimated cost</p>
            <p className="text-2xl font-bold">${stats.cost.toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Active providers</p>
            <p className="text-2xl font-bold">
              {data?.providers.filter((p) => p.isActive).length ?? 0}
            </p>
          </CardContent>
        </Card>
      </div>

      {data && (
        <Card>
          <CardContent className="pt-6">
            <Table
              headers={["Provider", "Model", "Status", "API key", "Active", "Actions"]}
              isEmpty={data.providers.length === 0}
            >
              {data.providers.map((p) => (
                <tr key={p.id} className="border-b border-input/60 last:border-0">
                  <td className="px-2 py-3">
                    <p className="font-medium">{p.label}</p>
                    <p className="text-xs text-muted-foreground">{p.provider}</p>
                  </td>
                  <td className="px-2 py-3">{p.model}</td>
                  <td className="px-2 py-3">
                    {p.isActive ? (
                      <StatusBadge value="active" />
                    ) : (
                      <StatusBadge value="inactive" />
                    )}
                  </td>
                  <td className="px-2 py-3">
                    {p.hasApiKey ? (
                      <StatusBadge value="configured" />
                    ) : (
                      <StatusBadge value="not_configured" />
                    )}
                  </td>
                  <td className="px-2 py-3">
                    <input
                      type="checkbox"
                      checked={p.isActive}
                      onChange={(e) => toggleProvider(p.id, e.target.checked)}
                      disabled={busy === p.id}
                      className="h-4 w-4"
                    />
                  </td>
                  <td className="px-2 py-3">
                    <Link href={`/saas-owner/ai/providers/${p.id}`}>
                      <Button size="sm">Settings</Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </Table>
          </CardContent>
        </Card>
      )}

      {showCreate && (
        <Card>
          <CardContent className="pt-6">
            <form onSubmit={create} className="grid gap-4">
              <Field label="Label">
                <input
                  required
                  className={inputClass}
                  value={form.label}
                  onChange={(e) => setForm({ ...form, label: e.target.value })}
                  placeholder="e.g. OpenAI GPT-4"
                />
              </Field>
              <Field label="Provider type">
                <select className={inputClass} value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })}>
                  {PROVIDERS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Model">
                <input className={inputClass} value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
              </Field>
              <Field label="Base URL (for OpenAI compatible)">
                <input className={inputClass} value={form.baseUrl} onChange={(e) => setForm({ ...form, baseUrl: e.target.value })} placeholder="https://api.example.com/v1" />
              </Field>
              <Field label="API Key">
                <input type="password" className={inputClass} value={form.apiKey} onChange={(e) => setForm({ ...form, apiKey: e.target.value })} placeholder="sk-..." />
              </Field>
              <Field label="Max tokens" hint="Maximum tokens per request">
                <input type="number" className={inputClass} value={form.maxTokens} onChange={(e) => setForm({ ...form, maxTokens: Number(e.target.value) })} />
              </Field>
              <Field label="Temperature">
                <input type="number" step="0.1" min="0" max="2" className={inputClass} value={form.temperature} onChange={(e) => setForm({ ...form, temperature: Number(e.target.value) })} />
              </Field>
              <div className="flex gap-2">
                <Button type="submit" disabled={busy === "create"}>
                  {busy === "create" ? "Creating…" : "Create provider"}
                </Button>
                <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}