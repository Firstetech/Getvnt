"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Shared presentation helpers for the platform-owner sections. */

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground leading-tight">{title}</h1>
        {description && <p className="mt-2 max-w-3xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Notice({ children, tone = "muted" }: { children: React.ReactNode; tone?: "muted" | "warning" | "success" }) {
  return (
    <p
      className={cn(
        "rounded-md border border-input px-3 py-2 text-xs leading-relaxed",
        tone === "warning" && "border-warning/40 bg-warning/10 text-foreground",
        tone === "success" && "border-success/40 bg-success/10 text-foreground",
        tone === "muted" && "text-muted-foreground",
      )}
    >
      {children}
    </p>
  );
}

export function StatGrid({ items }: { items: Array<{ label: string; value: React.ReactNode; hint?: string }> }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label}>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">{item.label}</p>
            <div className="text-2xl font-bold">{item.value}</div>
            {item.hint && <p className="text-xs text-muted-foreground">{item.hint}</p>}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function StatusBadge({ value }: { value: string }) {
  const variant =
    value === "active" || value === "ok" || value === "connected" || value === "delivered" || value === "sent" || value === "paid"
      ? "success"
      : value === "failed" || value === "error" || value === "suspended" || value === "down"
        ? "destructive"
        : value === "degraded" || value === "warning" || value === "pending" || value === "trialing"
          ? "secondary"
          : "outline";
  return <Badge variant={variant}>{value.replace(/[_-]+/g, " ")}</Badge>;
}

export function Table({
  headers,
  children,
  empty,
  isEmpty,
}: {
  headers: string[];
  children: React.ReactNode;
  empty?: string;
  isEmpty?: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-input text-xs uppercase tracking-wide text-muted-foreground">
            {headers.map((h) => (
              <th key={h} className="px-2 py-2 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isEmpty ? (
            <tr>
              <td colSpan={headers.length} className="px-2 py-6 text-center text-muted-foreground">
                {empty ?? "No records"}
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Field({
  label,
  children,
  hint,
  className,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring";

export function SectionCard({
  title,
  description,
  children,
  actions,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div className="space-y-1.5">
          <CardTitle className="text-base">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {actions}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export function ErrorText({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return <p className="text-sm text-destructive">{children}</p>;
}

export function Loading() {
  return <p className="py-8 text-sm text-muted-foreground">Loading…</p>;
}
