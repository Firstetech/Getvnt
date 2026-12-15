import { ReactNode } from "react";

export const metadata = {
  title: {
    default: "GETVNT - AI-Powered CRM & Lead Capture",
    description: "One Platform. Every Customer Relationship. More Opportunities.",
  },
  generator: "GETVNT MVP",
};

export default function LandingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background text-foreground transition-colors antialiased flex flex-col">
      <main className="flex-1">{children}</main>
    </div>
  );
}