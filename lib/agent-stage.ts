import { isDynamicToolUIPart, isToolUIPart, type UIMessage } from "ai";
import { docToolDefs } from "@/lib/agent-tools";

export type StageStep = {
  key: string;
  toolName: string;
  label: string;
  detail?: string;
  status: "running" | "done" | "error";
};

export type MessageBlock =
  | { kind: "reasoning"; key: string; text: string; streaming: boolean }
  | { kind: "text"; key: string; text: string }
  | { kind: "stage"; key: string; surface: "canvas" | "doc"; steps: StageStep[] };

const asRecord = (v: unknown): Record<string, unknown> =>
  typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {};

const cleanText = (v: unknown, max = 38) => {
  if (typeof v !== "string") return undefined;
  const s = v.replace(/\\n/g, " ").replace(/^#+\s*/, "").replace(/\s+/g, " ").trim();
  return s ? (s.length > max ? `${s.slice(0, max - 1)}…` : s) : undefined;
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const TOOL_LABELS: Record<
  string,
  (i: Record<string, unknown>) => { label: string; detail?: string }
> = {
  createText: (i) => ({ label: "Added title", detail: cleanText(i.text) }),
  createRectangle: (i) => ({ label: "Added node", detail: cleanText(i.label) ?? cleanText(i.id) }),
  createEllipse: (i) => ({
    label: "Added state node",
    detail: cleanText(i.label) ?? cleanText(i.id),
  }),
  createArrow: (i) => ({
    label: "Connected flow",
    detail:
      cleanText(i.label) ??
      (i.fromShapeId && i.toShapeId ? `${i.fromShapeId} → ${i.toShapeId}` : undefined),
  }),
  updateShape: (i) => ({ label: "Updated shape", detail: cleanText(i.id) }),
  deleteShape: (i) => ({ label: "Removed shape", detail: cleanText(i.id) }),
  createEntityTable: (i) => {
    const cols = Array.isArray(i.columns) ? i.columns.length : 0;
    return {
      label: `Created table "${typeof i.tableName === "string" ? i.tableName : "table"}"`,
      detail: cols ? plural(cols, "column") : undefined,
    };
  },
  addColumn: (i) => ({ label: "Added column", detail: cleanText(i.name) }),
  updateColumn: (i) => ({ label: "Updated column", detail: cleanText(i.columnName) }),
  removeColumn: (i) => ({ label: "Removed column", detail: cleanText(i.columnName) }),
  connectRelationship: (i) => ({
    label: "Linked relation",
    detail:
      i.fromTableId && i.toTableId ? `${i.fromTableId} → ${i.toTableId}` : undefined,
  }),
  insertDocContent: (i) => ({
    label: "Inserted spec section",
    detail: cleanText(i.markdown, 42),
  }),
  replaceDoc: (i) => ({
    label: "Drafted full specification",
    detail: cleanText(i.markdown, 42),
  }),
  updateDocBlock: (i) => ({
    label: "Refined doc block",
    detail: typeof i.blockId === "string" ? i.blockId.slice(0, 8) : undefined,
  }),
  deleteDocBlocks: (i) => {
    const count = Array.isArray(i.blockIds) ? i.blockIds.length : 0;
    return { label: count ? `Removed ${plural(count, "block")}` : "Removed blocks" };
  },
};

export function summarizeStageCounts(surface: "canvas" | "doc", steps: StageStep[]): string[] {
  const count = (...names: string[]) => steps.filter((s) => names.includes(s.toolName)).length;
  const items: string[] = [];

  if (surface === "doc") {
    const replaced = count("replaceDoc");
    const inserted = count("insertDocContent");
    const updated = count("updateDocBlock");
    const deleted = count("deleteDocBlocks");
    if (replaced) items.push(`${replaced} full draft`);
    if (inserted) items.push(plural(inserted, "section"));
    if (updated) items.push(plural(updated, "edit"));
    if (deleted) items.push(plural(deleted, "removal"));
    return items.length ? items : [plural(steps.length, "update")];
  }

  const titles = count("createText");
  const tables = count("createEntityTable");
  const nodes = count("createRectangle", "createEllipse");
  const links = count("createArrow", "connectRelationship");
  const edits = count("updateShape", "deleteShape", "addColumn", "updateColumn", "removeColumn");
  if (titles) items.push(plural(titles, "title"));
  if (tables) items.push(plural(tables, "table"));
  if (nodes) items.push(plural(nodes, "node"));
  if (links) items.push(plural(links, "link"));
  if (edits) items.push(plural(edits, "edit"));
  return items.length ? items : [plural(steps.length, "op")];
}

export function groupMessageBlocks(message: UIMessage): MessageBlock[] {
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
      if (part.text?.trim()) blocks.push({ kind: "text", key: `t-${index}`, text: part.text });
      return;
    }

    if (isToolUIPart(part) || isDynamicToolUIPart(part)) {
      const toolName = isDynamicToolUIPart(part)
        ? part.toolName
        : part.type.replace(/^tool-/, "");
      const surface: "canvas" | "doc" = toolName in docToolDefs ? "doc" : "canvas";
      const describe = TOOL_LABELS[toolName];
      const { label, detail } = describe ? describe(asRecord(part.input)) : { label: toolName };
      const output = asRecord(part.output);
      const status: StageStep["status"] =
        part.state === "output-error" || output.success === false
          ? "error"
          : part.state === "output-available"
          ? "done"
          : "running";

      const step: StageStep = { key: `${toolName}-${index}`, toolName, label, detail, status };
      const prev = blocks.at(-1);
      if (prev && prev.kind === "stage" && prev.surface === surface) prev.steps.push(step);
      else blocks.push({ kind: "stage", key: `s-${surface}-${index}`, surface, steps: [step] });
    }
  });

  return blocks;
}

export function activeStageLabel(messages: UIMessage[], isBusy: boolean): string {
  if (!isBusy) return "Ready";
  const lastPart = [...messages].reverse().find((m) => m.role === "assistant")?.parts.at(-1);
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
