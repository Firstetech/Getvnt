"use client";
export const dynamic = 'force-dynamic';

import { InvoiceManager } from "@/components/dashboard/InvoiceManager";

export default function InvoicesPage() {
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Invoices</h1>
      <InvoiceManager />
    </div>
  );
}