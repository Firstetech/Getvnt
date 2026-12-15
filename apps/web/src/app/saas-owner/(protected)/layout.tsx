import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuthOwner } from "@/lib/auth";
import { OwnerLogoutButton } from "@/components/OwnerLogoutButton";
import { OwnerNav } from "@/components/saas-owner/OwnerNav";
import { FooterSection } from "@/components/landing/FooterSection";

// Force dynamic rendering for the entire SaaS Owner section
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function SaasOwnerProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const owner = await getAuthOwner();
  if (!owner) redirect("/saas-owner/login");

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-input bg-background/95 px-6 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold tracking-tight">GETVNT Platform Owner</span>
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
            {owner.role.replace(/_/g, " ")}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden text-sm text-muted-foreground md:inline">{owner.email}</span>
          <Link href="/dashboard/overview" className="text-sm text-muted-foreground hover:text-foreground">
            Tenant app
          </Link>
          <OwnerLogoutButton />
        </div>
      </header>
      <OwnerNav />
      <main className="flex-1 p-6 lg:p-8">{children}</main>
      <FooterSection />
    </div>
  );
}