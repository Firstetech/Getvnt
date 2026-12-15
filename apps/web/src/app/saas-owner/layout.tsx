import { ReactNode } from "react";
import { FooterSection } from "@/components/landing/FooterSection";

// Force dynamic rendering for the entire SaaS Owner section
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default function SaasOwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <main className="flex-1">{children}</main>
      <FooterSection />
    </div>
  );
}