"use client";

import { useState } from "react";
import Image from "next/image";
import { Send, Square, Wand2 } from "lucide-react";
import { isToolUIPart, isDynamicToolUIPart } from "ai";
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

export function AgentChatPanel({
  chat,
  isReady,
}: {
  chat: WorkspaceAgentChat;
  isReady: boolean;
}) {
  const [input, setInput] = useState("");
  const { messages, sendMessage, stop, status, error } = chat;
  const openUpgrade = useUpgradeDialog();

  const isBusy = status === "submitted" || status === "streaming";

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || !isReady || isBusy) return;
    sendMessage({ text: trimmed });
    setInput("");
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 bottom-0 z-30">
      <ResizablePanelGroup orientation="horizontal">
        <ResizablePanel />
        <ResizableHandle className="pointer-events-auto" />
        <ResizablePanel
          defaultSize={360}
          minSize={280}
          maxSize={640}
          className="pointer-events-auto flex flex-col border-l border-[#dcdcd9] bg-white shadow-xl"
        >
          <div className="flex h-12 shrink-0 items-center gap-2 border-b border-[#e5e5e3] bg-[#fafaf9] px-4 text-sm font-semibold text-[#111111]">
            <Image
              src="/brand/logo-icon.png"
              alt="Agent-Board"
              width={18}
              height={18}
              className="size-4.5 rounded-sm"
            />
            <span>Agent-Board Agent</span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 bg-white">
            {messages.length === 0 ? (
              <p className="text-sm text-[#6b6b6a] leading-relaxed">
                Ask the agent to draw a diagram, write or edit the doc, or both. Say
                &ldquo;in the doc&rdquo; or &ldquo;on the canvas&rdquo; to keep it to one side.
              </p>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  className={`max-w-[85%] space-y-1.5 rounded-lg px-3 py-2 text-sm ${
                    message.role === "user"
                      ? "ml-auto bg-[#111111] text-white"
                      : "bg-[#f5f5f4] border border-[#e5e5e3] text-[#111111]"
                  }`}
                >
                  {message.parts.map((part, i) => {
                    if (part.type === "reasoning") {
                      const isStreaming = part.state === "streaming";
                      return (
                        <div key={i}>
                          <div className="mb-1 flex items-center gap-1.5">
                            <Wand2
                              className={`h-3 w-3 shrink-0 text-[#525252] ${
                                isStreaming ? "animate-pulse" : ""
                              }`}
                            />
                            <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#6b6b6a]">
                              {part.text ? "Agent reasoning" : "Thinking..."}
                            </span>
                          </div>
                          {part.text && (
                            <p className="text-[12px] leading-relaxed text-[#6b6b6a]">
                              {part.text}
                              {isStreaming && (
                                <span className="ml-0.5 inline-block h-3 w-0.5 animate-pulse align-middle bg-[#111111]" />
                              )}
                            </p>
                          )}
                        </div>
                      );
                    }
                    if (part.type === "text") return <span key={i}>{part.text}</span>;
                    if (isToolUIPart(part) || isDynamicToolUIPart(part)) {
                      const toolName = isDynamicToolUIPart(part)
                        ? part.toolName
                        : part.type.replace(/^tool-/, "");
                      return (
                        <div
                          key={i}
                          className="rounded-md border border-[#e2e2e0] bg-white px-2 py-1 font-mono text-xs text-[#525252]"
                        >
                          {part.state === "output-available" ? "✓" : "…"} {toolName}
                        </div>
                      );
                    }
                    return null;
                  })}
                </div>
              ))
            )}
            {isBusy && (
              <p className="flex items-center gap-1.5 font-mono text-xs text-[#6b6b6a]">
                <span className="inline-flex gap-0.5">
                  <span className="size-1 animate-bounce rounded-full bg-[#6b6b6a] [animation-delay:-0.3s]" />
                  <span className="size-1 animate-bounce rounded-full bg-[#6b6b6a] [animation-delay:-0.15s]" />
                  <span className="size-1 animate-bounce rounded-full bg-[#6b6b6a]" />
                </span>
                Thinking...
              </p>
            )}
            {error && (
              <p className="rounded-md border border-[#dcdcd9] bg-[#fafaf9] px-3 py-2 text-xs text-[#6b6b6a]">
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
          </div>

          <div className="flex shrink-0 items-end gap-2 border-t border-[#e5e5e3] bg-[#fafaf9] p-3">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={submitOnEnter(handleSend)}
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
              <Button size="icon" variant="outline" onClick={stop}>
                <Square className="size-3.5" />
              </Button>
            ) : (
              <Button
                size="icon"
                onClick={handleSend}
                disabled={!input.trim() || !isReady}
                className="bg-[#111111] text-white hover:bg-[#2a2a2a]"
              >
                <Send className="size-4" />
              </Button>
            )}
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
