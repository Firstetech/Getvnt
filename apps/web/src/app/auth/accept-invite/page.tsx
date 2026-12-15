"use client";
export const dynamic = 'force-dynamic';
import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Shield, AlertCircle } from "lucide-react";
import { FooterSection } from "@/components/landing/FooterSection";

function AcceptInviteForm() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [form, setForm] = useState({ name: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/accept-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, name: form.name, password: form.password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to accept this invitation.");
        return;
      }
      window.location.href = "/dashboard/overview";
    } catch {
      setError("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Shield className="h-12 w-12 text-primary drop-shadow-lg" aria-hidden="true" />
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.1] font-heading">
            Join your team{" "}
            <span className="bg-brand-gradient bg-clip-text text-transparent">Workspace.</span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mt-4">
            Set your name and password to activate your account.
          </p>
        </div>
        <div className="border border-input rounded-3xl shadow-2xl bg-card">
          <div className="p-6">
            <form onSubmit={submit} className="space-y-5">
              {error && (
                <div className="flex items-center gap-2 p-3 bg-destructive/10 text-destructive rounded-lg text-sm" role="alert">
                  <AlertCircle className="h-4 w-4" />
                  <span>{error}</span>
                </div>
              )}
              {!token && (
                <div className="p-3 bg-warning/10 text-warning rounded-lg text-sm">
                  This page needs an invitation link. Ask your administrator to resend it.
                </div>
              )}
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="name">Full name</label>
                <input
                  id="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  className="w-full px-4 py-3 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="Your name"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className="w-full px-4 py-3 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="At least 8 characters"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !token}
                className="w-full inline-flex items-center justify-center rounded-lg bg-primary text-primary-foreground px-4 py-3 text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
              >
                {loading ? "Activating..." : "Activate account"}
              </button>
            </form>
          </div>
          <div className="px-6 pb-6 text-center text-sm">
            <Link href="/auth/login" className="text-primary hover:underline">Already have an account? Sign in</Link>
          </div>
        </div>
      </div>
      <FooterSection />
    </div>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-muted-foreground">Loading...</div>}>
      <AcceptInviteForm />
    </Suspense>
  );
}