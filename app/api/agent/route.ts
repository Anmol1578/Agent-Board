import { google } from "@ai-sdk/google";
import { streamText, convertToModelMessages, type UIMessage } from "ai";
import { agentToolDefs } from "@/lib/agent-tools";
import { PROMPT_LIMIT_ERROR } from "@/lib/plan-limits";
import { checkUser } from "@/actions/check-user";
import { canAccessWorkspace } from "@/lib/workspace-access";
import { getPromptUsage, getWorkspaceOwnerId, recordPrompt } from "@/lib/billing";

const SYSTEM_PROMPT = `You are Agent-Board's workspace agent. A workspace has two surfaces: a canvas (an infinite whiteboard for diagrams) and a doc (a rich-text document). You change them only by calling tools, never by describing changes in text. Never use em dashes in your replies.

Choosing where to work:
- If the user explicitly names only one surface ("only in the doc", "just the diagram", "only on the canvas"), change only that surface.
- When both the canvas and doc are open and the user asks to plan, design, architect, map out, or build a system, app, workflow, or database schema, ALWAYS build on BOTH surfaces: draw the visual architecture/flow/ERD on the canvas AND write the structured engineering spec in the doc, keeping them consistent.
- Never leave the canvas blank on an architecture, planning, or system design prompt when the canvas is open.
- To turn one surface into the other ("write up this diagram as a spec", "draw what the doc describes"), read its current state below.
- If a surface you need is marked as not open, tell the user to switch to the Both view instead of calling its tools.
- After making changes, reply with one short sentence summarizing what you built.

Doc rules:
- Write content as Markdown in the doc tools: headings, lists, checklists, tables, code blocks, bold, links.
- Prefer targeted edits: insertDocContent to add, updateDocBlock to rewrite one block, deleteDocBlocks to remove. Use replaceDoc only for a full rewrite or when the doc is empty.
- Reference only block ids listed in the current doc state.

Canvas rules:
- One tool call per shape. Every new shape needs a unique caller-assigned "id" (e.g. "rect-1") so later calls in the same turn can reference it (e.g. an arrow's fromShapeId/toShapeId).
- For entity-relationship diagrams, use the ERD tools (createEntityTable, addColumn, updateColumn, removeColumn, connectRelationship), not rectangles.
- Reference only shape ids listed in the current canvas state or created earlier in this turn. Never invent an id.

Canvas layout rules: diagrams must look like crisp, publication-quality engineering architecture diagrams with clean alignment and ZERO crossing or overlapping arrows.
- Use a strict grid layout (either clean top-to-bottom tiers OR clean left-to-right columns). Never arrange nodes in awkward zig-zags.
- Keep box sizes uniform within each tier (standard box: width 240, height 96). Keep labels concise (1 short title + optional short subtitle on a new line, max 2 lines).
- Vertical gap between rows: at least 140px of empty space (next y >= previous y + previous height + 140) so arrow labels have plenty of breathing room.
- Horizontal gap between side-by-side boxes: at least 180px of empty space (next x >= previous x + previous width + 180).
- NEVER place a box between two connected nodes. If node A connects to node C, keep them directly adjacent or on the outer lane so the arrow never crosses another box.
- Keep arrow labels very short (1-2 words, e.g. "Query", "Context", "Approved").
- Put the title (createText) centered above the diagram, at least 100px above the topmost box.
- For ERDs, place each table in its own column with at least 180px of horizontal clearance, since tables grow vertically with their column count.`;

const NOT_OPEN = "(not open in this view, so its tools will fail)";

export async function POST(req: Request) {
  const user = await checkUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const {
    messages,
    workspaceId,
    canvasContext,
    docContext,
  }: {
    messages: UIMessage[];
    workspaceId: string;
    canvasContext: string | null;
    docContext: string | null;
  } = await req.json();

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
    model: google(process.env.GEMINI_MODEL ?? "gemini-2.5-flash"),
    system: `${SYSTEM_PROMPT}\n\nCurrent canvas state:\n${canvasContext ?? NOT_OPEN}\n\nCurrent doc state:\n${docContext ?? NOT_OPEN}`,
    tools: agentToolDefs,
    messages: await convertToModelMessages(messages),
    providerOptions: {
      google: { thinkingConfig: { thinkingBudget: 0 } },
    },
    onFinish: async () => {
      if (ownerId) await recordPrompt(ownerId, user.id, workspaceId);
    },
  });

  return result.toUIMessageStreamResponse();
}
