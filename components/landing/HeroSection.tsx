"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { SignUpButton, Show } from "@clerk/nextjs";
import {
  WorkspaceStudioMockup,
  STUDIO_SCENARIOS,
} from "@/components/landing/WorkspaceStudioMockup";
import { BracketPhrase } from "@/components/landing/SectionHeader";

export function HeroSection() {
  const [activeScenarioId, setActiveScenarioId] = useState<string>(STUDIO_SCENARIOS[0].id);
  const [runPulseKey, setRunPulseKey] = useState(0);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeScenario =
    STUDIO_SCENARIOS.find((s) => s.id === activeScenarioId) ?? STUDIO_SCENARIOS[0];

  const triggerSynthesis = () => {
    setRunPulseKey((prev) => prev + 1);
    setIsSynthesizing(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setIsSynthesizing(false);
    }, 650);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleSelectScenario = (id: string) => {
    setActiveScenarioId(id);
    triggerSynthesis();
  };

  return (
    <section
      id="top"
      className="relative z-10 w-full max-w-7xl mx-auto px-6 md:px-10 pt-12 pb-16 lg:pt-16 lg:pb-20"
    >
      {/* Top Split Row: Left Monochrome Headline | Right Concise Copy & Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start mb-10 lg:mb-12">
        {/* Left 7 Columns: Reference-Calibrated Monochrome Bracket Headline */}
        <div className="lg:col-span-7 animate-hero-rise">
          <h1 className="font-heading text-4xl sm:text-5xl lg:text-[3.35rem] font-medium tracking-tight text-[#6b6b6a] leading-[1.15]">
            Turn <BracketPhrase>your canvas</BracketPhrase> into living{" "}
            <BracketPhrase>system specs</BracketPhrase>
          </h1>
        </div>

        {/* Right 5 Columns: Description + Two Monochrome Action Buttons + Fact */}
        <div
          className="lg:col-span-5 flex flex-col items-start text-left animate-hero-rise"
          style={{ animationDelay: "80ms" }}
        >
          <p className="text-sm sm:text-base text-[#6b6b6a] leading-relaxed mb-5 max-w-[46ch]">
            Prompt one agent to draw architecture diagrams on tldraw while keeping BlockNote
            engineering specs synced for your team.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto mb-3.5">
            <Show when="signed-out">
              <SignUpButton mode="modal">
                <Button
                  size="lg"
                  className="h-10 px-5 rounded-md font-medium text-sm bg-[#111111] text-white hover:bg-[#2a2a2a] transition-all hover:-translate-y-px active:translate-y-0 gap-2 group cursor-pointer"
                >
                  <span>Start building free</span>
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </Button>
              </SignUpButton>
            </Show>
            <Show when="signed-in">
              <Button
                asChild
                size="lg"
                className="h-10 px-5 rounded-md font-medium text-sm bg-[#111111] text-white hover:bg-[#2a2a2a] transition-all hover:-translate-y-px active:translate-y-0 gap-2 group cursor-pointer"
              >
                <Link href="/dashboard">
                  <span>Start building free</span>
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Button>
            </Show>

            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-10 px-5 rounded-md font-medium text-sm border-[#d6d6d4] bg-white hover:bg-[#f0f0ee] text-[#111111] transition-colors cursor-pointer"
            >
              <Link href="#how-it-works">See how it works</Link>
            </Button>
          </div>

          <p className="font-mono text-[11px] text-[#6b6b6a]">
            Free plan includes 3 workspaces and 5 agent prompts/month · $0 to start.
          </p>
        </div>
      </div>

      {/* Spacious Full-Width Interactive Studio Frame Below */}
      <div className="w-full animate-hero-rise" style={{ animationDelay: "160ms" }}>
        <WorkspaceStudioMockup
          scenario={activeScenario}
          runPulseKey={runPulseKey}
          isSynthesizing={isSynthesizing}
          onSelectScenario={handleSelectScenario}
          onRunSynthesis={triggerSynthesis}
        />
      </div>
    </section>
  );
}

export default HeroSection;
