"use client";

import React from "react";
import { ArchitectureCanvas } from "./architecture/ArchitectureCanvas";
import { IsometricFeatureGrid } from "./architecture/IsometricFeatureGrid";
import { BracketPhrase, SectionHeader } from "./SectionHeader";

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="relative py-20 md:py-28 px-6 md:px-10 max-w-7xl mx-auto z-10 border-t border-border"
    >
      <SectionHeader
        className="mb-12"
        title={
          <>
            How the <BracketPhrase>agent pipeline</BracketPhrase> runs
          </>
        }
        description="Every prompt routes from the workspace canvas through task planning, tool permissions, and persistent storage before updating your living architecture spec."
      />

      {/* 2. Primary Animated Architecture Canvas (5-Layer Live Dataflow) */}
      <div className="mb-8">
        <ArchitectureCanvas />
      </div>

      {/* 3. Four Isometric Modular Architecture Cards */}
      <IsometricFeatureGrid />
    </section>
  );
}

export default HowItWorksSection;
