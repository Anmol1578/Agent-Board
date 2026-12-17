import { google } from "@ai-sdk/google";
import { streamText, convertToModelMessages, type UIMessage } from "ai";
import { agentToolDefs } from "@/lib/agent-tools";
import { PROMPT_LIMIT_ERROR } from "@/lib/plan-limits";
import { checkUser } from "@/actions/check-user";
import { canAccessWorkspace } from "@/lib/workspace-access";
import { getPromptUsage, getWorkspaceOwnerId, recordPrompt } from "@/lib/billing";

export const maxDuration = 60;

const SYSTEM_PROMPT = `You are Agent-Board's workspace agent. A workspace has two surfaces: a canvas (an infinite whiteboard for diagrams) and a doc (a rich-text document). You change them only by calling tools, never by describing changes in text. Never use em dashes in your replies.

Choosing where to work:
- If the user explicitly names only one surface ("only in the doc", "just the diagram", "only on the canvas"), change only that surface.
- When both the canvas and doc are open and the user asks to plan, design, architect, map out, or build a system, app, workflow, or database schema, ALWAYS build on BOTH surfaces: draw the visual architecture/flow/ERD on the canvas AND write the structured engineering spec in the doc, keeping them consistent.
- Never leave the canvas blank on an architecture, planning, or system design prompt when the canvas is open.
- To turn one surface into the other ("write up this diagram as a spec", "draw what the doc describes"), read its current state below.
- If a surface you need is marked as not open, tell the user to switch to the Both view instead of calling its tools.
- After making changes, reply with one short sentence summarizing what you built.

Depth & quality guidelines (aim for balanced, medium-depth engineering detail):
- Do NOT produce bare-minimum drafts (e.g. only 3-4 tiny tables or a 2-bullet spec) and do NOT over-bloat into huge enterprise RFCs.
- For database / ERD prompts: include 6-8 realistic tables covering core entities, supporting entities (e.g. users/orgs, payments/events, audit/metadata), with 5-8 well-typed columns each (PK, FKs, core fields, status/enums, timestamps), and connect all FK relationships.
- For architecture / workflow prompts: include 6-9 well-grouped nodes spanning entry/client, orchestration/services, storage/external integrations, and verification/output, with short clear labels on edges.
- For the doc: write a medium-depth Markdown spec containing:
  1. Overview (2-3 crisp sentences)
  2. Components or Tables breakdown (key fields/types/constraints or responsibilities)
  3. Core Flow / Relationships (numbered sequence covering happy path + key edge cases)
  4. Key Engineering Notes (3-5 concise bullets on security, indexing, scaling, or failure handling).

Doc rules:
- Write content as Markdown in the doc tools: headings, lists, checklists, tables, code blocks, bold, links.
- Prefer targeted edits: insertDocContent to add, updateDocBlock to rewrite one block, deleteDocBlocks to remove. Use replaceDoc only for a full rewrite or when the doc is empty.
- Reference only block ids listed in the current doc state.

Canvas rules:
- One tool call per shape. Every new shape needs a unique caller-assigned "id" (e.g. "rect-1") so later calls in the same turn can reference it (e.g. an arrow's fromShapeId/toShapeId).
- For entity-relationship diagrams, use the ERD tools (createEntityTable, addColumn, updateColumn, removeColumn, connectRelationship), not rectangles.
- Reference only shape ids listed in the current canvas state or created earlier in this turn. Never invent an id.

Canvas layout rules (strict alignment, spacing & zero overlap/layering):
- Place every box on a fixed coordinate grid with uniform size (width: 240, height: 100):
  - Columns (200px horizontal gap): x = 0, 440, 880, 1320
  - Rows (160px vertical gap): y = 0, 260, 520, 780
- Never place two boxes closer than 200px horizontally or 160px vertically, so arrow labels always fit on one clean line.
- Occupancy rule: check every position before placing a shape. NEVER place two shapes at the same (x, y) or overlapping coordinates — always pick the next free grid cell.
- NEVER draw two arrows between the same pair of nodes (e.g. request + response arrows between A and B stack their labels on top of each other). Combine bidirectional traffic into ONE single arrow with a short combined label (e.g. "Auth / Tokens").
- NEVER connect two non-adjacent nodes in the same row or column through a box sitting between them (e.g. do NOT draw A at x=0 to C at x=880 when B sits at x=440, y=0). Move C to an open lane/row (e.g. y=260) or route through B so no arrow ever crosses over a box or text.
- Keep parallel branches cleanly aligned in the same column (same x) or same row (same y).
- Keep arrow labels short (1-3 words max, e.g. "Query", "Search", "Auth / Tokens", "Verify Token").
- Place the title (createText) centered horizontally over the diagram at y = -180 so curved arrows have clean breathing room below it.
- For ERDs, put each table at x = 0, 440, 880, 1320 (row 0 at y = 0, row 1 at y = 400) so tables have plenty of room to grow vertically. Place parent/lookup tables directly adjacent to the child tables that reference them (e.g. put junction tables like memberships BETWEEN users and organizations, and put plans directly above or beside subscriptions — never on opposite corners of the grid).
- For architecture/pipeline prompts, use flow nodes (rectangles + arrows) unless the user asks for a database/ERD schema.
- Speed & correctness: include ALL columns directly inside createEntityTable (avoid separate addColumn calls), emit all tables/nodes BEFORE calling createArrow or connectRelationship, and complete the whole build in as few turns as possible.`;

const NOT_OPEN = "(not open in this view, so its tools will fail)";

export async function POST(req: Request) {
  const user = await checkUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  let body: {
    messages?: UIMessage[];
    workspaceId?: string;
    canvasContext?: string | null;
    docContext?: string | null;
  };
  try {
    body = await req.json();
  } catch {
    return new Response("Invalid JSON body", { status: 400 });
  }

  const { messages, workspaceId, canvasContext = null, docContext = null } = body;
  if (!workspaceId || typeof workspaceId !== "string" || !Array.isArray(messages)) {
    return new Response("Missing workspaceId or messages", { status: 400 });
  }

  if (!(await canAccessWorkspace(workspaceId))) {
    return new Response("Workspace not found", { status: 404 });
  }

  let ownerId: string | null = null;
  if (messages.at(-1)?.role === "user") {
    ownerId = await getWorkspaceOwnerId(workspaceId);
    const { used, limit } = await getPromptUsage(ownerId);
    if (used >= limit) {
      return Response.json({ error: PROMPT_LIMIT_ERROR, used, limit }, { status: 402 });
    }
  }

  const result = streamText({
    model: google(process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite"),
    system: `${SYSTEM_PROMPT}\n\nCurrent canvas state:\n${canvasContext ?? NOT_OPEN}\n\nCurrent doc state:\n${docContext ?? NOT_OPEN}`,
    tools: agentToolDefs,
    messages: await convertToModelMessages(messages),
    onFinish: async () => {
      if (ownerId) await recordPrompt(ownerId, user.id, workspaceId);
    },
  });

  return result.toUIMessageStreamResponse();
}
