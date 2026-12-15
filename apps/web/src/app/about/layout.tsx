import { ReactNode } from "react";
import { FooterSection } from "@/components/landing/FooterSection";

export const metadata = {
  title: {
    default: "GETVNT - About",
    description: "Learn about GETVNT and our mission",
  },
  generator: "GETVNT MVP",
};

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background text-foreground transition-colors antialiased flex flex-col">
      <main className="flex-1">{children}</main>
      <FooterSection />
    </div>
  );
}