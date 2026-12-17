"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  LayoutGrid,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  Square,
} from "lucide-react";
import type { UIMessage } from "ai";
import {
  activeStageLabel,
  groupMessageBlocks,
  summarizeStageCounts,
  type StageStep,
} from "@/lib/agent-stage";
import type { WorkspaceAgentChat } from "@/hooks/use-workspace-agent-chat";
import { Button } from "@/components/ui/button";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { MicButton } from "@/components/MicButton";
import { useUpgradeDialog } from "@/components/UpgradeDialog";
import { PROMPT_LIMIT_ERROR, UPGRADE_REASONS } from "@/lib/plan-limits";
import { submitOnEnter } from "@/lib/utils";

const QUICK_STARTERS = [
  "Design a SaaS billing database with plans and invoices",
  "Map out an OAuth2 login and token refresh flow",
  "Architect a multi-agent RAG pipeline with vector search",
];

function ReasoningCard({ text, streaming }: { text: string; streaming: boolean }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-lg border border-[#e5e5e3] bg-[#fafaf9] overflow-hidden">
      <button
        type="button"
        onClick={() => text && setExpanded((v) => !v)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-[#f2f2f0] cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0">
          {streaming ? (
            <Loader2 className="size-3.5 shrink-0 animate-spin text-[#111111]" />
          ) : (
            <Sparkles className="size-3.5 shrink-0 text-[#6b6b6a]" />
          )}
          <span className="font-mono text-[11px] font-medium text-[#111111]">
            {streaming ? "Planning architecture..." : "Planning complete"}
          </span>
        </div>
        {text &&
          (expanded ? (
            <ChevronDown className="size-3.5 text-[#6b6b6a] shrink-0" />
          ) : (
            <ChevronRight className="size-3.5 text-[#6b6b6a] shrink-0" />
          ))}
      </button>
      {(expanded || streaming) && text && (
        <div className="border-t border-[#e5e5e3] px-3 py-2 text-[11px] leading-relaxed text-[#6b6b6a] max-h-36 overflow-y-auto whitespace-pre-wrap">
          {text}
        </div>
      )}
    </div>
  );
}

function StageBuildCard({
  surface,
  steps,
}: {
  surface: "canvas" | "doc";
  steps: StageStep[];
}) {
  const [expanded, setExpanded] = useState(false);
  const doneCount = steps.filter((s) => s.status === "done").length;
  const errorCount = steps.filter((s) => s.status === "error").length;
  const isRunning = steps.some((s) => s.status === "running");
  const progress = Math.round(((doneCount + errorCount) / Math.max(steps.length, 1)) * 100);
  const summaryCounts = summarizeStageCounts(surface, steps);
  const previewNames = Array.from(
    new Set(
      steps
        .filter(
          (s) =>
            s.detail &&
            (s.toolName === "createRectangle" ||
              s.toolName === "createEllipse" ||
              s.toolName === "createEntityTable" ||
              s.toolName === "createText")
        )
        .map((s) => s.detail as string)
    )
  ).slice(0, 4);

  const Icon = surface === "canvas" ? LayoutGrid : FileText;
  const title =
    surface === "canvas"
      ? isRunning
        ? "Building canvas diagram"
        : errorCount
        ? "Canvas built with issues"
        : "Canvas diagram built"
      : isRunning
      ? "Writing specification doc"
      : errorCount
      ? "Doc updated with issues"
      : "Specification doc updated";

  return (
    <div className="rounded-lg border border-[#dcdcd9] bg-white overflow-hidden shadow-2xs">
      {/* Header Row */}
      <div className="px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`flex size-5 items-center justify-center rounded border shrink-0 ${
                isRunning
                  ? "border-[#111111] bg-[#111111] text-white"
                  : errorCount
                  ? "border-destructive/40 bg-destructive/10 text-destructive"
                  : "border-[#e2e2e0] bg-[#f5f5f4] text-[#111111]"
              }`}
            >
              {isRunning ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                <Icon className="size-3" />
              )}
            </span>
            <span className="text-xs font-semibold text-[#111111] truncate">
              {title}
            </span>
          </div>
          <span className="font-mono text-[10px] text-[#6b6b6a] tabular-nums shrink-0">
            {doneCount + errorCount}/{steps.length}
          </span>
        </div>

        {/* Thin Stage Progress Bar */}
        <div className="mt-2 h-1 w-full rounded-full bg-[#f0f0ee] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              errorCount ? "bg-destructive" : "bg-[#111111]"
            }`}
            style={{ width: `${Math.max(progress, isRunning ? 15 : 100)}%` }}
          />
        </div>

        {/* Human-readable Stage Summary */}
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {summaryCounts.map((item) => (
            <span
              key={item}
              className="rounded border border-[#e5e5e3] bg-[#fafaf9] px-1.5 py-0.5 font-mono text-[10px] text-[#525252]"
            >
              {item}
            </span>
          ))}
        </div>

        {/* Named Element Previews */}
        {previewNames.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {previewNames.map((name) => (
              <span
                key={name}
                className="rounded bg-[#f5f5f4] px-1.5 py-0.5 text-[10px] text-[#111111] truncate max-w-[140px]"
              >
                {name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Expandable Step Trace */}
      <div className="border-t border-[#f0f0ee] bg-[#fafaf9]">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="w-full flex items-center justify-between px-3 py-1.5 font-mono text-[10px] text-[#6b6b6a] hover:text-[#111111] transition-colors cursor-pointer"
        >
          <span>{expanded ? "Hide build steps" : "Show build steps"}</span>
          {expanded ? (
            <ChevronDown className="size-3" />
          ) : (
            <ChevronRight className="size-3" />
          )}
        </button>

        {expanded && (
          <div className="border-t border-[#f0f0ee] px-3 py-2 space-y-1.5 max-h-52 overflow-y-auto">
            {steps.map((step) => (
              <div
                key={step.key}
                className="flex items-start justify-between gap-2 text-[11px]"
              >
                <div className="flex items-start gap-1.5 min-w-0">
                  {step.status === "running" ? (
                    <Loader2 className="size-3 mt-0.5 shrink-0 animate-spin text-[#111111]" />
                  ) : step.status === "error" ? (
                    <AlertCircle className="size-3 mt-0.5 shrink-0 text-destructive" />
                  ) : (
                    <Check className="size-3 mt-0.5 shrink-0 text-[#111111]" />
                  )}
                  <span className="text-[#111111] truncate">
                    {step.label}
                    {step.detail ? (
                      <span className="text-[#6b6b6a]"> · {step.detail}</span>
                    ) : null}
                  </span>
                </div>
                <span className="font-mono text-[9px] text-[#8e8e8c] shrink-0">
                  {step.toolName}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const MessageItem = memo(function MessageItem({ message }: { message: UIMessage }) {
  const blocks = useMemo(() => groupMessageBlocks(message), [message]);

  if (message.role === "user") {
    const text = message.parts
      .filter((p) => p.type === "text")
      .map((p) => p.text)
      .join("");
    return (
      <div className="ml-auto max-w-[88%] rounded-xl bg-[#111111] px-3.5 py-2 text-xs sm:text-sm text-white leading-relaxed">
        {text}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {blocks.map((block) => {
        if (block.kind === "reasoning") {
          return (
            <ReasoningCard
              key={block.key}
              text={block.text}
              streaming={block.streaming}
            />
          );
        }
        if (block.kind === "stage") {
          return (
            <StageBuildCard
              key={block.key}
              surface={block.surface}
              steps={block.steps}
            />
          );
        }
        return (
          <p
            key={block.key}
            className="px-0.5 text-xs sm:text-sm leading-relaxed text-[#111111]"
          >
            {block.text}
          </p>
        );
      })}
    </div>
  );
});

const ChatComposer = memo(function ChatComposer({
  isReady,
  isBusy,
  onSend,
  onStop,
}: {
  isReady: boolean;
  isBusy: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
}) {
  const [input, setInput] = useState("");

  const submit = () => {
    const trimmed = input.trim();
    if (!trimmed || !isReady || isBusy) return;
    onSend(trimmed);
    setInput("");
  };

  return (
    <div className="flex shrink-0 items-end gap-2 border-t border-[#e5e5e3] bg-[#fafaf9] p-3">
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={submitOnEnter(submit)}
        placeholder="Ask Agent-Board..."
        rows={1}
        disabled={!isReady}
        className="max-h-32 flex-1 resize-none rounded-md border border-[#dcdcd9] bg-white px-3 py-2 text-sm text-[#111111] outline-none focus:border-[#111111] disabled:opacity-50"
      />
      <MicButton
        value={input}
        onChange={setInput}
        disabled={!isReady}
        className="text-[#6b6b6a] hover:text-[#111111]"
      />
      {isBusy ? (
        <Button size="icon" variant="outline" onClick={onStop}>
          <Square className="size-3.5" />
        </Button>
      ) : (
        <Button
          size="icon"
          onClick={submit}
          disabled={!input.trim() || !isReady}
          className="bg-[#111111] text-white hover:bg-[#2a2a2a]"
        >
          <Send className="size-4" />
        </Button>
      )}
    </div>
  );
});

const subscribeMd = (cb: () => void) => {
  const mql = window.matchMedia("(min-width: 768px)");
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
};
const getIsDesktop = () => window.matchMedia("(min-width: 768px)").matches;
const getServerIsDesktop = () => true;

export function AgentChatPanel({
  chat,
  isReady,
}: {
  chat: WorkspaceAgentChat;
  isReady: boolean;
}) {
  const endRef = useRef<HTMLDivElement | null>(null);
  const { messages, sendMessage, stop, status, error, clearHistory } = chat;
  const openUpgrade = useUpgradeDialog();
  const isDesktop = useSyncExternalStore(subscribeMd, getIsDesktop, getServerIsDesktop);

  const isBusy = status === "submitted" || status === "streaming";
  const stageLabel = useMemo(
    () => activeStageLabel(messages, isBusy),
    [messages, isBusy]
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "auto" });
  }, [messages.length, isBusy]);

  const handleSend = useCallback(
    (text: string) => {
      if (!isReady || isBusy) return;
      sendMessage({ text });
    },
    [isReady, isBusy, sendMessage]
  );

  const panelBody = (
    <div className="flex h-full w-full flex-col bg-white">
      {/* Panel Header with Live Stage Status */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-[#e5e5e3] bg-[#fafaf9] px-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#111111]">
          <Image
            src="/brand/logo-icon.png"
            alt="Agent-Board"
            width={18}
            height={18}
            className="h-4.5 w-auto rounded-sm"
          />
          <span>Agent-Board Agent</span>
        </div>
        <div className="flex items-center gap-1.5">
          {messages.length > 0 && !isBusy && (
            <button
              type="button"
              onClick={clearHistory}
              title="Clear chat history"
              aria-label="Clear chat history"
              className="inline-flex size-6 items-center justify-center rounded border border-[#e2e2e0] bg-white text-[#6b6b6a] hover:border-[#111111] hover:text-[#111111] transition-colors cursor-pointer"
            >
              <RotateCcw className="size-3" />
            </button>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e2e2e0] bg-white px-2 py-0.5 font-mono text-[10px] text-[#525252]">
            <span
              className={`size-1.5 rounded-full ${
                isBusy ? "bg-[#111111] animate-pulse" : "bg-[#6b6b6a]"
              }`}
            />
            <span>{stageLabel}</span>
          </span>
        </div>
      </div>

      {/* Conversation & Execution Timeline */}
      <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 bg-white">
        {messages.length === 0 ? (
          <div className="space-y-4 pt-2">
            <p className="text-xs leading-relaxed text-[#6b6b6a]">
              Ask Agent-Board to design an architecture diagram, create an ERD, or
              draft your living specification. Changes stream directly onto both
              surfaces.
            </p>
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#8e8e8c]">
                Quick starts
              </p>
              {QUICK_STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => handleSend(starter)}
                  disabled={!isReady || isBusy}
                  className="w-full rounded-lg border border-[#e5e5e3] bg-[#fafaf9] px-3 py-2 text-left text-xs text-[#111111] transition-colors hover:border-[#111111] hover:bg-white disabled:opacity-50 cursor-pointer"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <MessageItem key={message.id} message={message} />
          ))
        )}

        {isBusy && messages.at(-1)?.role === "user" && (
          <div className="flex items-center gap-2 rounded-lg border border-[#e5e5e3] bg-[#fafaf9] px-3 py-2 font-mono text-[11px] text-[#525252]">
            <Loader2 className="size-3.5 animate-spin text-[#111111]" />
            <span>Analyzing workspace context...</span>
          </div>
        )}

        {error && (
          <p className="rounded-lg border border-[#dcdcd9] bg-[#fafaf9] px-3 py-2 text-xs text-[#6b6b6a]">
            {error.message.includes(PROMPT_LIMIT_ERROR) ? (
              <>
                You&apos;re out of agent prompts this month.{" "}
                <button
                  type="button"
                  onClick={() => openUpgrade(UPGRADE_REASONS.prompts)}
                  className="font-medium text-[#111111] underline underline-offset-2"
                >
                  Upgrade
                </button>
              </>
            ) : (
              "Something went wrong. Try sending that again."
            )}
          </p>
        )}
        <div ref={endRef} />
      </div>

      {/* Composer Footer */}
      <ChatComposer
        isReady={isReady}
        isBusy={isBusy}
        onSend={handleSend}
        onStop={stop}
      />
    </div>
  );

  if (!isDesktop) {
    return (
      <div className="fixed inset-x-0 top-[96px] bottom-0 z-30 border-t border-[#dcdcd9] bg-white shadow-xl">
        {panelBody}
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 bottom-0 z-30">
      <ResizablePanelGroup orientation="horizontal">
        <ResizablePanel />
        <ResizableHandle className="pointer-events-auto" />
        <ResizablePanel
          defaultSize={380}
          minSize={300}
          maxSize={640}
          className="pointer-events-auto flex flex-col border-l border-[#dcdcd9] bg-white shadow-xl"
        >
          {panelBody}
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
