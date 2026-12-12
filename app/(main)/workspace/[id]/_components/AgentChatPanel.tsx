"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  LayoutGrid,
  Loader2,
  Send,
  Sparkles,
  Square,
} from "lucide-react";
import { isToolUIPart, isDynamicToolUIPart, type UIMessage } from "ai";
import { docToolDefs } from "@/lib/agent-tools";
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

type StageStep = {
  key: string;
  toolName: string;
  label: string;
  detail?: string;
  status: "running" | "done" | "error";
};

type MessageBlock =
  | { kind: "reasoning"; key: string; text: string; streaming: boolean }
  | { kind: "text"; key: string; text: string }
  | { kind: "stage"; key: string; surface: "canvas" | "doc"; steps: StageStep[] };

const QUICK_STARTERS = [
  "Design a SaaS billing database with plans and invoices",
  "Map out an OAuth2 login and token refresh flow",
  "Architect a multi-agent RAG pipeline with vector search",
];

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function truncateText(text: string, max = 38): string {
  const clean = text.replace(/\\n/g, " ").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

function describeToolCall(
  toolName: string,
  rawInput: unknown
): { label: string; detail?: string } {
  const input = asRecord(rawInput);

  switch (toolName) {
    case "createText":
      return {
        label: "Added title",
        detail: typeof input.text === "string" ? truncateText(input.text) : undefined,
      };
    case "createRectangle":
      return {
        label: "Added node",
        detail:
          typeof input.label === "string"
            ? truncateText(input.label)
            : typeof input.id === "string"
            ? input.id
            : undefined,
      };
    case "createEllipse":
      return {
        label: "Added state node",
        detail:
          typeof input.label === "string"
            ? truncateText(input.label)
            : typeof input.id === "string"
            ? input.id
            : undefined,
      };
    case "createArrow":
      return {
        label: "Connected flow",
        detail:
          typeof input.label === "string"
            ? truncateText(input.label)
            : typeof input.fromShapeId === "string" && typeof input.toShapeId === "string"
            ? `${input.fromShapeId} → ${input.toShapeId}`
            : undefined,
      };
    case "updateShape":
      return {
        label: "Updated shape",
        detail: typeof input.id === "string" ? input.id : undefined,
      };
    case "deleteShape":
      return {
        label: "Removed shape",
        detail: typeof input.id === "string" ? input.id : undefined,
      };
    case "createEntityTable": {
      const cols = Array.isArray(input.columns) ? input.columns.length : 0;
      const name = typeof input.tableName === "string" ? input.tableName : "table";
      return {
        label: `Created table "${name}"`,
        detail: cols ? `${cols} column${cols === 1 ? "" : "s"}` : undefined,
      };
    }
    case "addColumn":
      return {
        label: "Added column",
        detail: typeof input.name === "string" ? input.name : undefined,
      };
    case "updateColumn":
      return {
        label: "Updated column",
        detail: typeof input.columnName === "string" ? input.columnName : undefined,
      };
    case "removeColumn":
      return {
        label: "Removed column",
        detail: typeof input.columnName === "string" ? input.columnName : undefined,
      };
    case "connectRelationship":
      return {
        label: "Linked relation",
        detail:
          typeof input.fromTableId === "string" && typeof input.toTableId === "string"
            ? `${input.fromTableId} → ${input.toTableId}`
            : undefined,
      };
    case "insertDocContent":
      return {
        label: "Inserted spec section",
        detail:
          typeof input.markdown === "string"
            ? truncateText(input.markdown.replace(/^#+\s*/, ""), 42)
            : undefined,
      };
    case "replaceDoc":
      return {
        label: "Drafted full specification",
        detail:
          typeof input.markdown === "string"
            ? truncateText(input.markdown.replace(/^#+\s*/, ""), 42)
            : undefined,
      };
    case "updateDocBlock":
      return {
        label: "Refined doc block",
        detail: typeof input.blockId === "string" ? input.blockId.slice(0, 8) : undefined,
      };
    case "deleteDocBlocks": {
      const count = Array.isArray(input.blockIds) ? input.blockIds.length : 0;
      return {
        label: `Removed ${count || ""} block${count === 1 ? "" : "s"}`.trim(),
      };
    }
    default:
      return { label: toolName };
  }
}

function summarizeStageCounts(surface: "canvas" | "doc", steps: StageStep[]): string[] {
  if (surface === "doc") {
    const inserted = steps.filter((s) => s.toolName === "insertDocContent").length;
    const replaced = steps.filter((s) => s.toolName === "replaceDoc").length;
    const updated = steps.filter((s) => s.toolName === "updateDocBlock").length;
    const deleted = steps.filter((s) => s.toolName === "deleteDocBlocks").length;
    const items: string[] = [];
    if (replaced) items.push(`${replaced} full draft`);
    if (inserted) items.push(`${inserted} section${inserted === 1 ? "" : "s"}`);
    if (updated) items.push(`${updated} edit${updated === 1 ? "" : "s"}`);
    if (deleted) items.push(`${deleted} removal${deleted === 1 ? "" : "s"}`);
    return items.length ? items : [`${steps.length} update${steps.length === 1 ? "" : "s"}`];
  }

  const tables = steps.filter((s) => s.toolName === "createEntityTable").length;
  const nodes = steps.filter(
    (s) => s.toolName === "createRectangle" || s.toolName === "createEllipse"
  ).length;
  const titles = steps.filter((s) => s.toolName === "createText").length;
  const links = steps.filter(
    (s) => s.toolName === "createArrow" || s.toolName === "connectRelationship"
  ).length;
  const edits = steps.filter(
    (s) =>
      s.toolName === "updateShape" ||
      s.toolName === "deleteShape" ||
      s.toolName === "addColumn" ||
      s.toolName === "updateColumn" ||
      s.toolName === "removeColumn"
  ).length;

  const items: string[] = [];
  if (titles) items.push(`${titles} title${titles === 1 ? "" : "s"}`);
  if (tables) items.push(`${tables} table${tables === 1 ? "" : "s"}`);
  if (nodes) items.push(`${nodes} node${nodes === 1 ? "" : "s"}`);
  if (links) items.push(`${links} link${links === 1 ? "" : "s"}`);
  if (edits) items.push(`${edits} edit${edits === 1 ? "" : "s"}`);
  return items.length ? items : [`${steps.length} op${steps.length === 1 ? "" : "s"}`];
}

function groupMessageBlocks(message: UIMessage): MessageBlock[] {
  const blocks: MessageBlock[] = [];

  message.parts.forEach((part, index) => {
    if (part.type === "reasoning") {
      blocks.push({
        kind: "reasoning",
        key: `r-${index}`,
        text: part.text ?? "",
        streaming: part.state === "streaming",
      });
      return;
    }

    if (part.type === "text") {
      if (!part.text?.trim()) return;
      blocks.push({ kind: "text", key: `t-${index}`, text: part.text });
      return;
    }

    if (isToolUIPart(part) || isDynamicToolUIPart(part)) {
      const toolName = isDynamicToolUIPart(part)
        ? part.toolName
        : part.type.replace(/^tool-/, "");
      const surface: "canvas" | "doc" = toolName in docToolDefs ? "doc" : "canvas";
      const { label, detail } = describeToolCall(toolName, part.input);
      const output = asRecord(part.output);
      const status: StageStep["status"] =
        part.state === "output-error" || output.success === false
          ? "error"
          : part.state === "output-available"
          ? "done"
          : "running";

      const step: StageStep = {
        key: `${toolName}-${index}`,
        toolName,
        label,
        detail,
        status,
      };

      const prev = blocks.at(-1);
      if (prev && prev.kind === "stage" && prev.surface === surface) {
        prev.steps.push(step);
      } else {
        blocks.push({
          kind: "stage",
          key: `s-${surface}-${index}`,
          surface,
          steps: [step],
        });
      }
    }
  });

  return blocks;
}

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

function activeStageLabel(messages: UIMessage[], isBusy: boolean): string {
  if (!isBusy) return "Ready";
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  if (!lastAssistant) return "Thinking...";
  const lastPart = lastAssistant.parts.at(-1);
  if (!lastPart) return "Thinking...";
  if (lastPart.type === "reasoning") return "Planning...";
  if (isToolUIPart(lastPart) || isDynamicToolUIPart(lastPart)) {
    const toolName = isDynamicToolUIPart(lastPart)
      ? lastPart.toolName
      : lastPart.type.replace(/^tool-/, "");
    return toolName in docToolDefs ? "Writing doc..." : "Building canvas...";
  }
  return "Summarizing...";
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

export function AgentChatPanel({
  chat,
  isReady,
}: {
  chat: WorkspaceAgentChat;
  isReady: boolean;
}) {
  const endRef = useRef<HTMLDivElement | null>(null);
  const { messages, sendMessage, stop, status, error } = chat;
  const openUpgrade = useUpgradeDialog();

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
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e2e2e0] bg-white px-2 py-0.5 font-mono text-[10px] text-[#525252]">
              <span
                className={`size-1.5 rounded-full ${
                  isBusy ? "bg-[#111111] animate-pulse" : "bg-[#6b6b6a]"
                }`}
              />
              <span>{stageLabel}</span>
            </span>
          </div>

          {/* Conversation & Execution Timeline */}
          <div className="flex-1 space-y-4 overflow-y-auto p-4 bg-white">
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
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
