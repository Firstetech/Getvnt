"use client";
export const dynamic = 'force-dynamic';

import { BillingManager } from "@/components/dashboard/BillingManager";

export default function BillingPage() {
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Billing</h1>
      <BillingManager />
    </div>
  );
}