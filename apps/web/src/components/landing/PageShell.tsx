import { SiteHeader } from "@/components/landing/site-header";
import { FooterSection } from "@/components/landing/FooterSection";
import { ReactNode } from "react";

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <div className="pt-19">{children}</div>
      <FooterSection />
    </div>
  );
}