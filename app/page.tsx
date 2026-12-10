import React from "react";
import { TextureBackground } from "@/components/landing/TextureBackground";
import { HeroSection } from "@/components/landing/HeroSection";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { PricingSection } from "@/components/landing/PricingSection";
import { CtaSection } from "@/components/landing/CtaSection";
import { LandingFooter } from "@/components/landing/LandingFooter";

export default function Home() {
  return (
    <div className="relative min-h-screen bg-background text-foreground overflow-x-hidden container-lines">
      <TextureBackground />

      <main className="relative z-10 flex flex-col">
        {/* Hero Section */}
        <HeroSection />

        {/* How It Works Architecture Pipeline */}
        <HowItWorksSection />

        {/* Pricing */}
        <PricingSection />

        {/* Closing Call to Action */}
        <CtaSection />
      </main>

      {/* Footer */}
      <LandingFooter />
    </div>
  );
}
