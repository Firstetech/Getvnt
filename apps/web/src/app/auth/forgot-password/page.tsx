"use client";
export const dynamic = 'force-dynamic';
import Link from "next/link";
import { Shield, KeyRound } from "lucide-react";
import { FooterSection } from "@/components/landing/FooterSection";

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Shield className="h-12 w-12 text-primary drop-shadow-lg" aria-hidden="true" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground leading-[1.1] font-heading">
            Reset your{" "}
            <span className="bg-brand-gradient bg-clip-text text-transparent">Password.</span>
          </h1>
        </div>
        <div className="border border-input rounded-3xl shadow-2xl bg-card p-6 space-y-4">
          <div className="flex items-center gap-2 text-foreground">
            <KeyRound className="h-5 w-5 text-primary" />
            <p className="font-medium">Ask a workspace owner or administrator</p>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            For security, password resets are performed by an owner or administrator of your workspace.
            They can update your account from <span className="font-medium text-foreground">Settings → Users</span>,
            or send a new invitation link if your account has not been activated yet.
          </p>
          <p className="text-sm text-muted-foreground leading-relaxed">
            If you are the only owner, contact platform support from the email address registered to your account.
          </p>
          <Link
            href="/auth/login"
            className="inline-flex w-full items-center justify-center rounded-lg bg-primary text-primary-foreground px-4 py-3 text-sm font-medium hover:bg-primary/90"
          >
            Back to sign in
          </Link>
        </div>
      </div>
      <FooterSection />
    </div>
  );
}