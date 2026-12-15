import ClientComponents from "@/components/landing/ClientComponents";

export const metadata = {
  title: {
    default: "GETVNT - AI-Powered CRM & Lead Capture",
    description: "One Platform. Every Customer Relationship. More Opportunities.",
  },
  generator: "GETVNT MVP",
};

// Force dynamic rendering since this page uses client components
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default function LandingPage() {
  return <ClientComponents />;
}