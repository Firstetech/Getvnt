import LandingPageContent from "@/components/landing/LandingPageContent";

export const metadata = {
  title: {
    default: "GETVNT - AI-Powered CRM & Lead Capture",
    description: "One Platform. Every Customer Relationship. More Opportunities.",
  },
};

// This is a server component that renders the landing page directly
export default function HomePage() {
  return <LandingPageContent />;
}