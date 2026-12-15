"use client";
export const dynamic = 'force-dynamic';

import { ContentManager } from "@/components/dashboard/ContentManager";

export default function ContentsPage() {
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Contents</h1>
      <ContentManager />
    </div>
  );
}
