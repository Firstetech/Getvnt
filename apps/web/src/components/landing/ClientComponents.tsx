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

export default function ClientComponents() {
  return (
    <div className="min-h-screen bg-background antialiased">
      <SiteHeader />

      <main>
        {/* Hero */}
        <HeroSection />

        {/* Trust / logo strip */}
        <TrustStripSection />

        {/* 8 feature cards */}
        <FeaturesSection />

        {/* 4-step how it works */}
        <HowItWorksSection />

        {/* CRM product showcase */}
        <CrmShowcaseSection />

        {/* 4 pricing plans */}
        <PricingSection />

        {/* Testimonials + FAQ */}
        <TestimonialsSection />

        {/* Final full-width CTA */}
        <FinalCTASection />
      </main>

      <FooterSection />
    </div>
  );
}
