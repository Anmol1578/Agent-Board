"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Share2,
  MousePointer,
  Hand,
  Square,
  ArrowUpRight,
  Type,
  Check,
  LayoutGrid,
  Play,
  Terminal,
  Database,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";

export interface StudioNodeSpec {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  metric: string;
  sourceOp: string;
  payloadPreview: string;
}

export interface StudioLayerSpec {
  id: string;
  title: string;
  sub: string;
  sourceOp: string;
  items: { name: string; meta: string; status: string }[];
  payloadPreview: string;
}

export interface StudioScenario {
  id: string;
  label: string;
  prompt: string;
  breadcrumb: string;
  summary: string;
  services: {
    id: string;
    name: string;
    detail: string;
    tag: string;
  }[];
  nodes: StudioNodeSpec[];
  layers: StudioLayerSpec[];
  schemaSummary: string;
}

export const STUDIO_SCENARIOS: StudioScenario[] = [
  {
    id: "rag-mcp-pipeline",
    label: "RAG + MCP Pipeline",
    prompt: "Design an agent tool router connecting MCP servers, vector index, and runner",
    breadcrumb: "Agent runtime",
    summary:
      "One agent plans the DAG route, resolves typed MCP tool schemas, retrieves context from Qdrant and Redis, and verifies diffs in an isolated sandbox.",
    services: [
      {
        id: "planner",
        name: "DAG Router",
        detail: "Step ordering & conditional tool branching",
        tag: "01 Planner",
      },
      {
        id: "mcp",
        name: "Tool Registry",
        detail: "14 typed MCP schemas & JSON-RPC bindings",
        tag: "02 MCP",
      },
      {
        id: "memory",
        name: "Memory Tier",
        detail: "Qdrant semantic index + Redis session cache",
        tag: "Retrieval",
      },
      {
        id: "runner",
        name: "Sandbox Agent",
        detail: "Executes patch, tsc --noEmit & unit tests",
        tag: "03 Runner",
      },
    ],
    nodes: [
      {
        id: "planner",
        tag: "01 PLANNER",
        title: "DAG Router",
        subtitle: "Step Ordering",
        metric: "3 steps · 42ms",
        sourceOp: "dag.plan() → route_id: rt_84f2",
        payloadPreview: `{ steps: ["mcp.resolve", "qdrant.query", "sandbox.verify"], latencyMs: 42 }`,
      },
      {
        id: "mcp",
        tag: "02 MCP",
        title: "Tool Registry",
        subtitle: "Typed Schemas",
        metric: "14 tools · JSON-RPC",
        sourceOp: "mcp.callTool(\"search_docs\") → schema v2",
        payloadPreview: `{ server: "mcp-core", toolsLoaded: 14, validatedSchema: true, timeoutMs: 3000 }`,
      },
      {
        id: "runner",
        tag: "03 RUNNER",
        title: "Sandbox Agent",
        subtitle: "Build & Verify",
        metric: "exit 0 · 410ms",
        sourceOp: "runner.exec() → diff applied cleanly",
        payloadPreview: `{ container: "sbx_09", filesPatched: 3, typeErrors: 0, testsPassed: "18/18" }`,
      },
    ],
    layers: [
      {
        id: "memory",
        title: "Memory tier",
        sub: "Retrieval",
        sourceOp: "retrieval.fetch() → top_k: 8 · cache HIT",
        items: [
          { name: "Qdrant", meta: "Semantic index", status: "12,480 vecs · 0.91" },
          { name: "Redis", meta: "Session cache", status: "HIT · 4ms TTL 15m" },
        ],
        payloadPreview: `{ collection: "workspace_chunks", topK: 8, cosineTop: 0.91, redisHit: true }`,
      },
      {
        id: "verification",
        title: "Verification",
        sub: "Isolated",
        sourceOp: "verify.suite() → tsc + vitest passed",
        items: [
          { name: "Typecheck", meta: "tsc --noEmit", status: "0 errors · 190ms" },
          { name: "Unit Tests", meta: "Sandbox check", status: "18/18 passed · 410ms" },
        ],
        payloadPreview: `{ tsc: "0 errors", suite: "18/18 passed", isolatedNet: true, durationMs: 600 }`,
      },
    ],
    schemaSummary: "DAG Router → MCP Tool Registry → Memory (Qdrant + Redis) → Sandbox Verify",
  },
];

interface WorkspaceStudioMockupProps {
  scenario?: StudioScenario;
  runPulseKey?: number;
  isSynthesizing?: boolean;
  onSelectScenario?: (id: string) => void;
  onRunSynthesis?: () => void;
}

const TRACE_ORDER = ["planner", "mcp", "memory", "runner", "verification"] as const;

export function WorkspaceStudioMockup({
  scenario = STUDIO_SCENARIOS[0],
  runPulseKey = 0,
  isSynthesizing = false,
  onRunSynthesis,
}: WorkspaceStudioMockupProps) {
  const [activeTab, setActiveTab] = useState<"both" | "canvas">("both");
  const [selectedEntity, setSelectedEntity] = useState<string>("planner");
  const [activeTool, setActiveTool] = useState<"select" | "hand" | "box" | "arrow" | "text">("select");
  const [copiedShare, setCopiedShare] = useState(false);
  const [runCount, setRunCount] = useState(14);
  const [isRunningTrace, setIsRunningTrace] = useState(false);
  const [traceStep, setTraceStep] = useState<string | null>(null);
  const traceTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTraceTimers = () => {
    traceTimersRef.current.forEach((t) => clearTimeout(t));
    traceTimersRef.current = [];
  };

  useEffect(() => {
    return () => clearTraceTimers();
  }, []);

  const handleRunTrace = () => {
    clearTraceTimers();
    onRunSynthesis?.();
    setIsRunningTrace(true);
    setTraceStep(TRACE_ORDER[0]);
    setSelectedEntity(TRACE_ORDER[0]);

    TRACE_ORDER.slice(1).forEach((stepId, idx) => {
      const t = setTimeout(() => {
        setTraceStep(stepId);
        setSelectedEntity(stepId);
      }, (idx + 1) * 480);
      traceTimersRef.current.push(t);
    });

    const finishTimer = setTimeout(() => {
      setIsRunningTrace(false);
      setTraceStep(null);
      setRunCount((prev) => prev + 1);
    }, TRACE_ORDER.length * 480 + 250);
    traceTimersRef.current.push(finishTimer);
  };

  const handleShare = () => {
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 1800);
  };

  const inspectedNode =
    scenario.nodes.find((n) => n.id === selectedEntity) ??
    scenario.layers.find((l) => l.id === selectedEntity) ??
    scenario.nodes[0];

  const isWorking = isSynthesizing || isRunningTrace;

  return (
    <div className="w-full rounded-xl border border-[#dcdcd9] bg-white shadow-studio overflow-hidden select-none">
      {/* 1. Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between border-b border-[#e5e5e3] px-4 py-2.5 bg-[#fafaf9] text-xs font-mono gap-3">
        {/* Left: Workspace Breadcrumb */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 pr-1">
            <span className="size-2.5 rounded-full bg-[#d4d4d2] inline-block" />
            <span className="size-2.5 rounded-full bg-[#d4d4d2] inline-block" />
            <span className="size-2.5 rounded-full bg-[#d4d4d2] inline-block" />
          </div>
          <span className="text-[#d4d4d2]">|</span>
          <span className="font-semibold text-[#111111]">Agent-Board</span>
          <span className="text-[#8e8e8c]">/</span>
          <span className="text-[#6b6b6a] truncate">{scenario.breadcrumb}</span>
        </div>

        {/* Center: View Mode Switcher */}
        <div className="flex items-center rounded-md border border-[#e2e2e0] bg-[#f2f2f0] p-0.5">
          <button
            type="button"
            onClick={() => setActiveTab("both")}
            className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
              activeTab === "both"
                ? "bg-[#111111] text-white"
                : "text-[#6b6b6a] hover:text-[#111111]"
            }`}
          >
            Split
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("canvas")}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
              activeTab === "canvas"
                ? "bg-[#111111] text-white"
                : "text-[#6b6b6a] hover:text-[#111111]"
            }`}
          >
            <LayoutGrid className="size-3" />
            <span>Canvas</span>
          </button>
        </div>

        {/* Right: Collaborators + Share */}
        <div className="flex items-center gap-2.5">
          <div className="hidden sm:flex items-center -space-x-1.5">
            <div className="flex size-5 items-center justify-center rounded-full bg-[#111111] text-[9px] font-semibold text-white ring-2 ring-white">
              S
            </div>
            <div className="flex size-5 items-center justify-center rounded-full bg-[#525252] text-[9px] font-semibold text-white ring-2 ring-white">
              A
            </div>
            <div className="flex size-5 items-center justify-center rounded-full bg-[#e5e5e3] text-[9px] font-semibold text-[#111111] ring-2 ring-white">
              AI
            </div>
          </div>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#d6d6d4] bg-white px-2.5 py-1 text-[11px] font-medium text-[#111111] hover:bg-[#f5f5f4] transition-colors cursor-pointer"
          >
            {copiedShare ? (
              <Check className="size-3 text-[#111111]" />
            ) : (
              <Share2 className="size-3" />
            )}
            <span>{copiedShare ? "Copied" : "Share"}</span>
          </button>
        </div>
      </div>

      {/* 2. Integrated Prompt Command Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#e5e5e3] bg-white px-4 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <Terminal className="size-3.5 text-[#6b6b6a] shrink-0" />
          <span className="font-mono text-xs text-[#111111] truncate">
            &ldquo;{scenario.prompt}&rdquo;
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="px-2.5 py-1 rounded font-mono text-[11px] bg-[#111111] text-white font-medium">
            {scenario.label}
          </span>
          <button
            type="button"
            onClick={handleRunTrace}
            disabled={isRunningTrace}
            className="inline-flex items-center gap-1.5 rounded border border-[#d6d6d4] bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-[#111111] hover:bg-[#f5f5f4] disabled:opacity-70 transition-colors cursor-pointer"
          >
            {isRunningTrace ? (
              <>
                <RefreshCw className="size-2.5 animate-spin" />
                <span>Running</span>
              </>
            ) : (
              <>
                <Play className="size-2.5 fill-current" />
                <span>Run #{runCount}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 3. Dual Split Workbench (BlockNote Spec | tldraw Canvas) */}
      <div
        className={`grid grid-cols-1 min-h-[450px] bg-white ${
          activeTab === "both" ? "lg:grid-cols-[350px_1fr]" : "lg:grid-cols-1"
        }`}
      >
        {/* LEFT PANE: BlockNote Spec */}
        {activeTab === "both" && (
          <div
            key={`${scenario.id}-${runPulseKey}-doc`}
            className="p-5 sm:p-6 font-sans text-left border-b lg:border-b-0 lg:border-r border-[#e5e5e3] bg-white flex flex-col justify-between animate-spec-flash"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#6b6b6a]">
                  BlockNote Spec
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] font-medium transition-colors ${
                    isWorking
                      ? "border-[#111111] bg-[#111111] text-white"
                      : "border-[#e2e2e0] bg-[#f5f5f4] text-[#111111]"
                  }`}
                >
                  <span>{isWorking ? "Executing..." : "Synced"}</span>
                </span>
              </div>

              <h3 className="text-lg font-semibold text-[#111111] tracking-tight mb-1.5">
                {scenario.breadcrumb}
              </h3>

              <p className="text-xs text-[#6b6b6a] leading-relaxed mb-5">
                {scenario.summary}
              </p>

              {/* Architecture Services */}
              <div className="mb-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#6b6b6a] mb-2">
                  Pipeline Nodes
                </div>
                <ul className="space-y-1.5">
                  {scenario.services.map((svc) => {
                    const isActive = selectedEntity === svc.id || traceStep === svc.id;
                    return (
                      <li
                        key={svc.id}
                        onClick={() => setSelectedEntity(svc.id)}
                        className={`px-3 py-2 rounded-lg border transition-all cursor-pointer ${
                          isActive
                            ? "bg-[#f5f5f4] border-[#111111] shadow-2xs"
                            : "border-transparent hover:bg-[#fafaf9] hover:border-[#e5e5e3]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#111111]">
                            {svc.name}
                          </span>
                          <span
                            className={`font-mono text-[10px] font-medium ${
                              isActive ? "text-[#111111]" : "text-[#6b6b6a]"
                            }`}
                          >
                            {svc.tag}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#6b6b6a] mt-0.5">
                          {svc.detail}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            {/* Bottom Execution Order Strip */}
            <div className="border-t border-[#e5e5e3] pt-3 mt-2">
              <div className="font-mono text-[9px] uppercase tracking-wider text-[#6b6b6a] mb-1">
                Execution Flow
              </div>
              <p className="font-mono text-[10px] text-[#111111] leading-relaxed">
                {scenario.schemaSummary}
              </p>
            </div>
          </div>
        )}

        {/* RIGHT PANE: Interactive RAG + MCP Architecture Canvas */}
        <div
          key={`${scenario.id}-${runPulseKey}-canvas`}
          className="relative p-5 sm:p-6 overflow-hidden bg-[#f7f7f6] flex flex-col justify-between"
        >
          {/* Fine Architectural Dot Grid */}
          <div
            className="absolute inset-0 pointer-events-none opacity-75"
            style={{
              backgroundImage:
                "radial-gradient(circle, #c8c8c6 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          />

          {/* Animated Multiplayer Collaborator Cursor (Sam) */}
          <div className="hidden sm:flex items-center gap-1 absolute top-14 right-16 z-20 pointer-events-none animate-cursor-glide">
            <svg width="13" height="15" viewBox="0 0 13 15" fill="none">
              <path
                d="M1 1L5.2 13L7.1 7.8L12 5.9L1 1Z"
                fill="#525252"
                stroke="#ffffff"
                strokeWidth="1.2"
              />
            </svg>
            <span className="rounded bg-[#525252] px-1.5 py-0.5 font-mono text-[9px] font-medium text-white shadow-xs">
              Sam
            </span>
          </div>

          {/* Animated AI Agent Cursor */}
          <div className="hidden sm:flex items-center gap-1 absolute bottom-28 left-24 z-20 pointer-events-none animate-agent-glide">
            <svg width="13" height="15" viewBox="0 0 13 15" fill="none">
              <path
                d="M1 1L5.2 13L7.1 7.8L12 5.9L1 1Z"
                fill="#111111"
                stroke="#ffffff"
                strokeWidth="1.2"
              />
            </svg>
            <span className="rounded bg-[#111111] px-1.5 py-0.5 font-mono text-[9px] font-medium text-white shadow-xs">
              Agent
            </span>
          </div>

          {/* Canvas Architecture Graph */}
          <div className="relative z-10 flex-1 flex flex-col justify-between gap-2 animate-spec-flash">
            {/* Row 1: Top 3 Agent Pipeline Nodes */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 pt-1">
              {scenario.nodes.map((node) => {
                const isSelected = selectedEntity === node.id;
                const isTraceActive = traceStep === node.id;
                return (
                  <div
                    key={node.id}
                    onClick={() => setSelectedEntity(node.id)}
                    className={`relative rounded-lg border p-3.5 text-left transition-all cursor-pointer bg-white ${
                      isSelected || isTraceActive
                        ? "border-[#111111] ring-1 ring-[#111111]/20 shadow-sm"
                        : "border-[#dededc] hover:border-[#a3a3a0]"
                    }`}
                  >
                    {(isSelected || isTraceActive) && (
                      <>
                        <span className="absolute -top-1 -left-1 size-2 bg-white border border-[#111111]" />
                        <span className="absolute -top-1 -right-1 size-2 bg-white border border-[#111111]" />
                        <span className="absolute -bottom-1 -left-1 size-2 bg-white border border-[#111111]" />
                        <span className="absolute -bottom-1 -right-1 size-2 bg-white border border-[#111111]" />
                      </>
                    )}

                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono text-[9px] tracking-wider text-[#6b6b6a] font-semibold">
                        {node.tag}
                      </span>
                      <span className="font-mono text-[9px] text-[#525252] bg-[#f5f5f4] border border-[#e2e2e0] rounded px-1.5 py-0.5 tabular-nums">
                        {node.metric}
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm font-semibold text-[#111111] leading-snug">
                      {node.title}
                    </div>
                    <div className="font-mono text-[10px] text-[#6b6b6a] mt-0.5">
                      {node.subtitle}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Clean Unclipped SVG Connector Bus Between Top Nodes & Bottom Tiers */}
            <div className="relative h-16 w-full pointer-events-none hidden sm:block">
              <svg
                viewBox="0 0 720 64"
                preserveAspectRatio="none"
                className="w-full h-full overflow-visible"
              >
                <defs>
                  <marker
                    id="rag-arrow"
                    viewBox="0 0 8 8"
                    refX="6"
                    refY="4"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 7 4 L 0 7 z" fill="#111111" />
                  </marker>
                </defs>

                {/* Top horizontal spine: DAG Router (120) <-> Tool Registry (360) <-> Sandbox Agent (600) */}
                <path
                  d="M 120 0 L 120 18 L 360 18 L 360 0"
                  fill="none"
                  stroke="#a3a3a0"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                />
                <circle r="2.6" fill="#111111">
                  <animateMotion
                    path="M 120 0 L 120 18 L 360 18 L 360 0"
                    dur="2.4s"
                    repeatCount="indefinite"
                  />
                </circle>

                <path
                  d="M 360 18 L 600 18 L 600 0"
                  fill="none"
                  stroke="#a3a3a0"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                />
                <circle r="2.6" fill="#111111">
                  <animateMotion
                    path="M 360 18 L 600 18 L 600 0"
                    dur="2.1s"
                    begin="0.4s"
                    repeatCount="indefinite"
                  />
                </circle>

                {/* Left branch: Tool Registry (360) -> Memory tier (180) */}
                <path
                  d="M 360 18 C 360 40, 180 28, 180 62"
                  fill="none"
                  stroke="#525252"
                  strokeWidth="1.35"
                  strokeOpacity={traceStep === "mcp" || traceStep === "memory" ? 0.95 : 0.45}
                  markerEnd="url(#rag-arrow)"
                />
                <circle r="2.8" fill="#111111">
                  <animateMotion
                    path="M 360 18 C 360 40, 180 28, 180 62"
                    dur="2.5s"
                    repeatCount="indefinite"
                  />
                </circle>

                {/* Right branch: Sandbox Agent (600) -> Verification (540) */}
                <path
                  d="M 600 18 C 600 40, 540 28, 540 62"
                  fill="none"
                  stroke="#111111"
                  strokeWidth="1.35"
                  strokeOpacity={traceStep === "runner" || traceStep === "verification" ? 0.95 : 0.45}
                  markerEnd="url(#rag-arrow)"
                />
                <circle r="2.8" fill="#111111">
                  <animateMotion
                    path="M 600 18 C 600 40, 540 28, 540 62"
                    dur="2.2s"
                    begin="0.6s"
                    repeatCount="indefinite"
                  />
                </circle>
              </svg>

              {/* Connector Labels */}
              <div className="absolute top-[10px] left-[28%] -translate-x-1/2 rounded border border-[#dededc] bg-white px-2 py-0.5 font-mono text-[9px] text-[#525252] shadow-2xs">
                tool_calls[]
              </div>
              <div className="absolute top-[10px] left-[69%] -translate-x-1/2 rounded border border-[#dededc] bg-white px-2 py-0.5 font-mono text-[9px] text-[#525252] shadow-2xs">
                top_k=8 · exit 0
              </div>
            </div>

            {/* Row 2: Memory Tier & Verification Containers with Live Working Telemetry */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {scenario.layers.map((layer) => {
                const isSelected = selectedEntity === layer.id || traceStep === layer.id;
                const Icon = layer.id === "memory" ? Database : ShieldCheck;
                return (
                  <div
                    key={layer.id}
                    onClick={() => setSelectedEntity(layer.id)}
                    className={`rounded-lg border border-dashed p-3.5 cursor-pointer transition-colors ${
                      isSelected
                        ? "border-[#111111] bg-[#ececea]"
                        : "border-[#b5b5b2] bg-[#f1f1ef] hover:border-[#111111]"
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] text-[#111111] font-semibold mb-2">
                      <span className="inline-flex items-center gap-1.5">
                        <Icon className="size-3 text-[#525252]" />
                        <span>{layer.title}</span>
                      </span>
                      <span className="font-normal text-[#6b6b6a]">{layer.sub}</span>
                    </div>
                    <div className="space-y-1.5 font-mono text-[11px]">
                      {layer.items.map((item) => (
                        <div
                          key={item.name}
                          className="rounded-md bg-white px-3 py-1.5 border border-[#e2e2e0] flex items-center justify-between gap-2 whitespace-nowrap"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-[#111111] font-medium">{item.name}</span>
                            <span className="text-[#6b6b6a] text-[10px] hidden xl:inline">
                              · {item.meta}
                            </span>
                          </div>
                          <span className="text-[#111111] text-[10px] tabular-nums shrink-0">
                            {item.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live Trace / Selected Node Inspector Strip */}
            <div className="rounded-lg border border-[#dededc] bg-white px-3.5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-mono text-[11px]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="rounded bg-[#111111] px-1.5 py-0.5 text-[9px] font-semibold text-white shrink-0">
                  TRACE
                </span>
                <span className="text-[#111111] font-medium truncate">
                  {inspectedNode.sourceOp}
                </span>
              </div>
              <span className="text-[10px] text-[#6b6b6a] truncate">
                {inspectedNode.payloadPreview}
              </span>
            </div>

            {/* Bottom Canvas Toolbar + Zoom Readout */}
            <div className="relative z-10 pt-1 flex items-center justify-between">
              <span className="font-mono text-[10px] text-[#6b6b6a] bg-white border border-[#e2e2e0] rounded px-2 py-0.5">
                100%
              </span>

              <div className="inline-flex items-center gap-1 rounded-lg border border-[#e2e2e0] bg-white px-2 py-1 shadow-xs">
                <button
                  type="button"
                  onClick={() => setActiveTool("select")}
                  aria-label="Select tool"
                  className={`p-1.5 rounded transition-colors cursor-pointer ${
                    activeTool === "select"
                      ? "bg-[#111111] text-white"
                      : "text-[#6b6b6a] hover:text-[#111111] hover:bg-[#f5f5f4]"
                  }`}
                >
                  <MousePointer className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTool("hand")}
                  aria-label="Pan canvas"
                  className={`p-1.5 rounded transition-colors cursor-pointer ${
                    activeTool === "hand"
                      ? "bg-[#111111] text-white"
                      : "text-[#6b6b6a] hover:text-[#111111] hover:bg-[#f5f5f4]"
                  }`}
                >
                  <Hand className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTool("box")}
                  aria-label="Add shape"
                  className={`p-1.5 rounded transition-colors cursor-pointer ${
                    activeTool === "box"
                      ? "bg-[#111111] text-white"
                      : "text-[#6b6b6a] hover:text-[#111111] hover:bg-[#f5f5f4]"
                  }`}
                >
                  <Square className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTool("arrow")}
                  aria-label="Draw connector"
                  className={`p-1.5 rounded transition-colors cursor-pointer ${
                    activeTool === "arrow"
                      ? "bg-[#111111] text-white"
                      : "text-[#6b6b6a] hover:text-[#111111] hover:bg-[#f5f5f4]"
                  }`}
                >
                  <ArrowUpRight className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTool("text")}
                  aria-label="Add text"
                  className={`p-1.5 rounded transition-colors cursor-pointer ${
                    activeTool === "text"
                      ? "bg-[#111111] text-white"
                      : "text-[#6b6b6a] hover:text-[#111111] hover:bg-[#f5f5f4]"
                  }`}
                >
                  <Type className="size-3.5" />
                </button>
              </div>

              <span className="font-mono text-[10px] text-[#6b6b6a] hidden sm:inline">
                tldraw + Yjs
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default WorkspaceStudioMockup;
