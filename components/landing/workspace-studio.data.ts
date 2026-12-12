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
  services: { id: string; name: string; detail: string; tag: string }[];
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
      { id: "planner", name: "DAG Router", detail: "Step ordering & conditional tool branching", tag: "01 Planner" },
      { id: "mcp", name: "Tool Registry", detail: "14 typed MCP schemas & JSON-RPC bindings", tag: "02 MCP" },
      { id: "memory", name: "Memory Tier", detail: "Qdrant semantic index + Redis session cache", tag: "Retrieval" },
      { id: "runner", name: "Sandbox Agent", detail: "Executes patch, tsc --noEmit & unit tests", tag: "03 Runner" },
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
        sourceOp: `mcp.callTool("search_docs") → schema v2`,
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
