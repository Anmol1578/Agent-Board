"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp } from "lucide-react";
import { createWorkspace } from "@/actions/workspace";
import { useFetch } from "@/hooks/use-fetch";
import { Button } from "@/components/ui/button";
import { MicButton } from "@/components/MicButton";
import { useUpgradeDialog } from "@/components/UpgradeDialog";
import { UPGRADE_REASONS } from "@/lib/plan-limits";
import { submitOnEnter } from "@/lib/utils";

const MAX_NAME_LENGTH = 48;

const EXAMPLE_PROMPTS = [
  "Design a SaaS billing database with plans, seats, and invoices",
  "Map out an OAuth2 authentication and token refresh flow",
  "Architect a multi-agent RAG pipeline with vector search",
];

function nameFromPrompt(prompt: string) {
  const firstLine = prompt.trim().split("\n")[0];
  const name =
    firstLine.length <= MAX_NAME_LENGTH
      ? firstLine
      : firstLine.slice(0, MAX_NAME_LENGTH).replace(/\s+\S*$/, "");
  const clean = name.replace(/[\s.,:;!?-]+$/, "");
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

export function DashboardPrompt() {
  const [prompt, setPrompt] = useState("");
  const router = useRouter();
  const { fn: createWorkspaceFn, loading } = useFetch(createWorkspace);
  const openUpgrade = useUpgradeDialog();
  const busy = loading ?? false;

  const handleSubmit = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || busy) return;
    const result = await createWorkspaceFn(nameFromPrompt(trimmed), trimmed);
    if (!result) return;
    if ("limit" in result) return openUpgrade(UPGRADE_REASONS[result.limit]);
    router.push(`/workspace/${result.workspace.id}?prompt=${encodeURIComponent(trimmed)}`);
  };

  return (
    <section className="mx-auto mb-12 w-full max-w-4xl px-4 py-8 text-center">
      <h1 className="font-heading text-3xl font-semibold tracking-tight text-[#111111] md:text-4xl">
        What are we planning today?
      </h1>
      <p className="mt-2 text-sm sm:text-base text-[#6b6b6a]">
        Turn any idea into a structured architecture diagram and synced engineering spec.
      </p>

      <div className="mx-auto mt-7 max-w-3xl rounded-2xl border border-[#dcdcd9] bg-white p-3 text-left shadow-sm transition focus-within:border-[#111111] focus-within:ring-2 focus-within:ring-[#111111]/10">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={submitOnEnter(handleSubmit)}
          placeholder="e.g. Architect a real-time analytics pipeline with Kafka, ClickHouse, and API specs"
          rows={2}
          disabled={busy}
          autoFocus
          className="field-sizing-content max-h-60 min-h-14 w-full resize-none bg-transparent px-2 pt-1 text-base leading-6 text-[#111111] outline-none placeholder:text-[#8e8e8c]"
        />
        <div className="mt-1 flex items-center justify-between gap-2 pl-2">
          <span className="font-mono text-[11px] text-[#6b6b6a]">
            Shift + Enter for a new line
          </span>
          <div className="flex items-center gap-1.5">
            <MicButton
              value={prompt}
              onChange={setPrompt}
              disabled={busy}
              className="rounded-full text-[#6b6b6a] hover:text-[#111111]"
            />
            <Button
              size="icon"
              onClick={handleSubmit}
              disabled={!prompt.trim() || busy}
              aria-label="Create workspace"
              className="rounded-full bg-[#111111] text-white hover:bg-[#2a2a2a]"
            >
              <ArrowUp className="size-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-4 flex max-w-3xl flex-wrap justify-center gap-2">
        {EXAMPLE_PROMPTS.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => setPrompt(example)}
            disabled={busy}
            className="rounded-full border border-[#dcdcd9] bg-white px-3.5 py-1.5 text-xs text-[#6b6b6a] transition-colors hover:border-[#111111] hover:text-[#111111] cursor-pointer"
          >
            {example}
          </button>
        ))}
      </div>
    </section>
  );
}
