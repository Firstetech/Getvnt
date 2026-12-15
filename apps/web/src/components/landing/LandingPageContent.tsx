"use client";

import { SiteHeader } from "@/components/landing/site-header";
import { HeroSection } from "@/components/landing/HeroSection";
import { TrustStripSection } from "@/components/landing/TrustStripSection";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { CrmShowcaseSection } from "@/components/landing/CrmShowcaseSection";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { PricingSection } from "@/components/landing/PricingSection";
import { TestimonialsSection } from "@/components/landing/TestimonialsSection";
import { FinalCTASection } from "@/components/landing/FinalCTASection";
import { FooterSection } from "@/components/landing/FooterSection";

export default function LandingPageContent() {
  return (
    <div className="min-h-screen bg-background antialiased">
      <div className="flex min-h-screen flex-col">
        <SiteHeader />

        <main className="flex-1">
          <HeroSection />
          <TrustStripSection />
          <FeaturesSection />
          <HowItWorksSection />
          <CrmShowcaseSection />
          <PricingSection />
          <TestimonialsSection />
          <FinalCTASection />
        </main>

        <FooterSection />
      </div>
    </div>
  );
}
