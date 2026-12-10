import React from "react";

interface BracketPhraseProps {
  children: React.ReactNode;
}

/**
 * Corner-bracket highlight matching the hero monochrome editorial typography.
 */
export function BracketPhrase({ children }: BracketPhraseProps) {
  return (
    <span className="relative inline-block px-2 py-0.5 mx-0.5 text-[#111111] font-semibold">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 size-2.5 border-t-[2.5px] border-l-[2.5px] border-[#111111]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 size-2.5 border-b-[2.5px] border-r-[2.5px] border-[#111111]"
      />
      {children}
    </span>
  );
}

interface SectionHeaderProps {
  title: React.ReactNode;
  description: string;
  className?: string;
}

/**
 * Shared 12-column architectural split header with hairline divider and bracket accent.
 */
export function SectionHeader({
  title,
  description,
  className = "mb-10",
}: SectionHeaderProps) {
  return (
    <div
      className={`relative grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center pb-8 border-b border-[#e5e5e3] ${className}`}
    >
      {/* Subtle architectural baseline ticks at the ends of the divider */}
      <span
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute -bottom-[3px] left-0 size-1.5 bg-[#111111]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute -bottom-[3px] right-0 size-1.5 border border-[#111111] bg-[#f5f5f4]"
      />

      <div className="lg:col-span-7 text-left">
        <h2 className="font-heading text-3xl sm:text-4xl lg:text-[2.65rem] font-medium tracking-tight text-[#6b6b6a] leading-[1.16]">
          {title}
        </h2>
      </div>

      <div className="lg:col-span-5 relative lg:pl-8 lg:border-l lg:border-[#e5e5e3] text-left">
        <span
          aria-hidden="true"
          className="hidden lg:block absolute top-1.5 -left-[3px] w-[5px] h-4 bg-[#111111]"
        />
        <p className="text-sm sm:text-base text-[#6b6b6a] leading-relaxed max-w-[46ch]">
          {description}
        </p>
      </div>
    </div>
  );
}
