"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { SignUpButton, Show } from "@clerk/nextjs";

export function CtaSection() {
  return (
    <section className="relative py-20 px-6 md:px-10 max-w-7xl mx-auto z-10 text-center">
      <div className="relative rounded-2xl border border-[#dcdcd9] bg-white p-8 sm:p-14 overflow-hidden shadow-studio">
        <div className="relative z-10 flex flex-col items-center">
          {/* Centered Agent-Board Logo before text starts */}
          <div className="mb-8 flex justify-center">
            <Image
              src="/brand/logo-navbar.png"
              alt="Agent-Board"
              width={480}
              height={180}
              className="h-16 sm:h-20 md:h-24 w-auto"
              priority
            />
          </div>

          <h2 className="font-heading text-3xl sm:text-4xl font-semibold tracking-tight text-foreground max-w-2xl mx-auto mb-4">
            Ship visual system architectures without doc drift.
          </h2>

          <p className="text-muted-foreground text-base max-w-xl mx-auto mb-8 leading-relaxed">
            Create your first workspace in under a minute. Sync canvas diagrams, BlockNote specs, and agent runs across your team.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Show when="signed-out">
              <SignUpButton mode="modal">
                <Button
                  size="lg"
                  className="h-11 px-8 rounded-lg font-medium text-sm bg-[#111111] text-white hover:bg-[#2a2a2a] gap-2 group cursor-pointer"
                >
                  <span>Start building free</span>
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </SignUpButton>
            </Show>
            <Show when="signed-in">
              <Button
                asChild
                size="lg"
                className="h-11 px-8 rounded-lg font-medium text-sm bg-[#111111] text-white hover:bg-[#2a2a2a] gap-2 group cursor-pointer"
              >
                <Link href="/dashboard">
                  <span>Start building free</span>
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
            </Show>

            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-11 px-6 rounded-lg font-medium text-sm border-[#d4d4d2] bg-white hover:bg-[#f5f5f4] cursor-pointer"
            >
              <Link href="#how-it-works">See how it works</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CtaSection;
