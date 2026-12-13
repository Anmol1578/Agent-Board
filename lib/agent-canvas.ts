import {
  createShapeId,
  toRichText,
  type Editor,
  type TLShape,
  type TLShapeId,
  type TLShapePartial,
  type VecModel,
} from "tldraw";
import {
  TABLE_WIDTH,
  getTableHeight,
  newRow,
  rowAnchorY,
  type EntityRow,
  type EntityTableShape,
} from "@/components/EntityTable/EntityTableShape";
import { canvasToolDefs, fail, normalizeModelText, ok, type ToolResult } from "@/lib/agent-tools";

export type ShapeIdMap = Map<string, TLShapeId>;

export function summarizeCanvas(editor: Editor) {
  const shapes = editor.getCurrentPageShapes();
  if (shapes.length === 0) return "(empty canvas)";
  return shapes.map(summarizeShape).join("\n");
}

function summarizeShape(shape: TLShape) {
  const base = `- id: ${shape.id}, type: ${shape.type}, position: (${Math.round(shape.x)}, ${Math.round(shape.y)})`;
  if (shape.type === "entity-table") {
    const { tableName, rows } = (shape as EntityTableShape).props;
    const columns = rows.map(
      (r) => `${r.name}:${r.dataType}${r.isPK ? " PK" : ""}${r.isFK ? " FK" : ""}`
    );
    return `${base}, table: "${tableName}", columns: [${columns.join(", ")}]`;
  }
  const text = "richText" in shape.props ? plainText(shape.props.richText) : "";
  return text ? `${base}, label: "${text}"` : base;
}

function plainText(node: unknown): string {
  if (typeof node !== "object" || node === null) return "";
  const { text, content } = node as { text?: string; content?: unknown[] };
  return [text ?? "", ...(content ?? []).map(plainText)].filter(Boolean).join(" ");
}

const richText = (text: string) => toRichText(normalizeModelText(text));

function resolveNewId(idMap: ShapeIdMap, callerId: string) {
  const id = idMap.get(callerId) ?? createShapeId();
  idMap.set(callerId, id);
  return id;
}

function lookupShape(editor: Editor, idMap: ShapeIdMap, id: string) {
  return editor.getShape(idMap.get(id) ?? (id as TLShapeId));
}

function lookupTable(editor: Editor, idMap: ShapeIdMap, id: string) {
  const shape = lookupShape(editor, idMap, id);
  return shape?.type === "entity-table" ? (shape as EntityTableShape) : undefined;
}

function rowAnchor(
  table: EntityTableShape,
  columnName: string,
  side: "left" | "right" | "center" = "center"
): VecModel {
  const index = table.props.rows.findIndex((r) => r.name === columnName);
  const x = side === "right" ? 1 : side === "left" ? 0 : 0.5;
  return { x, y: index === -1 ? 0.5 : rowAnchorY(index, table.props.rows.length) };
}

function findFreePosition(
  editor: Editor,
  x: number,
  y: number,
  w: number,
  h: number
): { x: number; y: number } {
  const pad = 60;
  const existing = editor
    .getCurrentPageShapes()
    .filter((s) => s.type === "geo" || s.type === "entity-table")
    .map((s) => editor.getShapePageBounds(s.id))
    .filter((b): b is NonNullable<typeof b> => !!b);

  const overlaps = (cx: number, cy: number) =>
    existing.some(
      (b) =>
        cx < b.maxX + pad &&
        cx + w + pad > b.minX &&
        cy < b.maxY + pad &&
        cy + h + pad > b.minY
    );

  if (!overlaps(x, y)) return { x, y };

  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 6; col++) {
      const cx = x + col * 440;
      const cy = y + row * 260;
      if (!overlaps(cx, cy)) return { x: cx, y: cy };
    }
  }
  return { x, y };
}

function pointToSegmentDist(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0.05, Math.min(0.95, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function computeAvoidBend(
  editor: Editor,
  fromId: TLShapeId,
  toId: TLShapeId,
  fromCenter: VecModel,
  toCenter: VecModel
): number {
  const others = editor
    .getCurrentPageShapes()
    .filter((s) => (s.type === "geo" || s.type === "entity-table") && s.id !== fromId && s.id !== toId);

  for (const s of others) {
    const b = editor.getShapePageBounds(s.id);
    if (!b) continue;
    const minX = Math.min(fromCenter.x, toCenter.x) - 20;
    const maxX = Math.max(fromCenter.x, toCenter.x) + 20;
    const minY = Math.min(fromCenter.y, toCenter.y) - 20;
    const maxY = Math.max(fromCenter.y, toCenter.y) + 20;
    if (b.center.x < minX || b.center.x > maxX || b.center.y < minY || b.center.y > maxY) {
      continue;
    }
    const dist = pointToSegmentDist(
      b.center.x,
      b.center.y,
      fromCenter.x,
      fromCenter.y,
      toCenter.x,
      toCenter.y
    );
    if (dist < Math.max(b.w, b.h) * 0.55) {
      const existingBentCount = editor
        .getCurrentPageShapes()
        .filter((sh) => sh.type === "arrow" && "bend" in sh.props && sh.props.bend !== 0)
        .length;
      const sign = existingBentCount % 2 === 0 ? -1 : 1;
      return sign * 105;
    }
  }
  return 0;
}

function findExistingArrowBetween(editor: Editor, a: TLShapeId, b: TLShapeId) {
  for (const shape of editor.getCurrentPageShapes()) {
    if (shape.type !== "arrow") continue;
    const bindings = editor.getBindingsFromShape(shape.id, "arrow");
    const s = bindings.find((x) => x.props.terminal === "start")?.toId;
    const e = bindings.find((x) => x.props.terminal === "end")?.toId;
    if ((s === a && e === b) || (s === b && e === a)) {
      return { shape, reversed: s === b && e === a };
    }
  }
  return null;
}

function createArrowBetween(
  editor: Editor,
  arrowId: TLShapeId,
  from: { id: TLShapeId; anchor?: VecModel },
  to: { id: TLShapeId; anchor?: VecModel },
  label?: string
) {
  const fromBounds = editor.getShapePageBounds(from.id);
  const toBounds = editor.getShapePageBounds(to.id);
  if (!fromBounds || !toBounds) return fail("Could not resolve shape bounds");

  // Merge duplicate or opposite-direction arrows between the same pair of nodes
  // so two labels never stack on top of each other.
  if (!from.anchor && !to.anchor) {
    const existing = findExistingArrowBetween(editor, from.id, to.id);
    if (existing) {
      const existingLabel =
        "richText" in existing.shape.props ? plainText(existing.shape.props.richText) : "";
      const mergedLabel =
        label && existingLabel && !existingLabel.includes(label)
          ? `${existingLabel} / ${label}`
          : existingLabel || label;
      editor.updateShape({
        id: existing.shape.id,
        type: "arrow",
        props: {
          ...(existing.reversed && { arrowheadStart: "arrow" }),
          ...(mergedLabel && { richText: richText(mergedLabel) }),
        },
      } as TLShapePartial<TLShape>);
      return ok();
    }
  }

  const bend = computeAvoidBend(
    editor,
    from.id,
    to.id,
    fromBounds.center,
    toBounds.center
  );

  editor.createShape({
    id: arrowId,
    type: "arrow",
    props: {
      start: { x: fromBounds.center.x, y: fromBounds.center.y },
      end: { x: toBounds.center.x, y: toBounds.center.y },
      ...(from.anchor && to.anchor && { color: "grey", size: "s" }),
      ...(bend !== 0 && { bend }),
      ...(label && { richText: richText(label) }),
    },
  });
  for (const [terminal, end] of [
    ["start", from],
    ["end", to],
  ] as const) {
    editor.createBinding({
      type: "arrow",
      fromId: arrowId,
      toId: end.id,
      props: {
        terminal,
        normalizedAnchor: end.anchor ?? { x: 0.5, y: 0.5 },
        isPrecise: !!end.anchor,
        isExact: false,
      },
    });
  }
  return ok();
}

function fontSizeToStyle(px: number) {
  if (px <= 18) return "s";
  if (px <= 24) return "m";
  if (px <= 36) return "l";
  return "xl";
}

export function executeCanvasTool(
  editor: Editor,
  idMap: ShapeIdMap,
  toolName: string,
  rawInput: unknown
): ToolResult {
  const defs = canvasToolDefs;
  switch (toolName) {
    case "createRectangle":
    case "createEllipse": {
      const input = defs[toolName].inputSchema.parse(rawInput);
      const pos = findFreePosition(
        editor,
        input.position.x,
        input.position.y,
        input.width,
        input.height
      );
      editor.createShape({
        id: resolveNewId(idMap, input.id),
        type: "geo",
        x: pos.x,
        y: pos.y,
        props: {
          geo: toolName === "createRectangle" ? "rectangle" : "ellipse",
          w: input.width,
          h: input.height,
          ...(input.label && { richText: richText(input.label) }),
        },
      });
      return ok();
    }

    case "createText": {
      const input = defs.createText.inputSchema.parse(rawInput);
      editor.createShape({
        id: resolveNewId(idMap, input.id),
        type: "text",
        x: input.position.x,
        y: input.position.y,
        props: {
          richText: richText(input.text),
          ...(input.fontSize && { size: fontSizeToStyle(input.fontSize) }),
        },
      });
      return ok();
    }

    case "createArrow": {
      const input = defs.createArrow.inputSchema.parse(rawInput);
      const from = lookupShape(editor, idMap, input.fromShapeId);
      const to = lookupShape(editor, idMap, input.toShapeId);
      if (!from || !to) return fail("fromShapeId or toShapeId does not refer to a known shape");
      return createArrowBetween(
        editor,
        resolveNewId(idMap, input.id),
        { id: from.id },
        { id: to.id },
        input.label
      );
    }

    case "updateShape": {
      const input = defs.updateShape.inputSchema.parse(rawInput);
      const shape = lookupShape(editor, idMap, input.id);
      if (!shape) return fail("Unknown shape id");
      editor.updateShape({
        id: shape.id,
        type: shape.type,
        ...(input.position && { x: input.position.x, y: input.position.y }),
        props: {
          ...(input.width && { w: input.width }),
          ...(input.height && { h: input.height }),
          ...(input.label && "richText" in shape.props && { richText: richText(input.label) }),
        },
      } as TLShapePartial<TLShape>);
      return ok();
    }

    case "deleteShape": {
      const input = defs.deleteShape.inputSchema.parse(rawInput);
      const shape = lookupShape(editor, idMap, input.id);
      if (!shape) return fail("Unknown shape id");
      editor.deleteShape(shape.id);
      return ok();
    }

    case "createEntityTable": {
      const input = defs.createEntityTable.inputSchema.parse(rawInput);
      const rows = input.columns.map(newRow);
      const h = getTableHeight(rows.length);
      const pos = findFreePosition(editor, input.position.x, input.position.y, TABLE_WIDTH, h);
      editor.createShape<EntityTableShape>({
        id: resolveNewId(idMap, input.id),
        type: "entity-table",
        x: pos.x,
        y: pos.y,
        props: { w: TABLE_WIDTH, h, tableName: input.tableName, rows },
      });
      return ok();
    }

    case "addColumn":
    case "updateColumn":
    case "removeColumn": {
      const { tableId, ...column } = defs[toolName].inputSchema.parse(rawInput);
      const table = lookupTable(editor, idMap, tableId);
      if (!table) return fail("Unknown table id");
      const rows = columnRows(table.props.rows, toolName, column);
      if (!rows) {
        return fail(`No column named "${"columnName" in column ? column.columnName : ""}"`);
      }
      editor.updateShape<EntityTableShape>({
        id: table.id,
        type: "entity-table",
        props: { rows, h: getTableHeight(rows.length) },
      });
      return ok();
    }

    case "connectRelationship": {
      const input = defs.connectRelationship.inputSchema.parse(rawInput);
      const fromTable = lookupTable(editor, idMap, input.fromTableId);
      const toTable = lookupTable(editor, idMap, input.toTableId);
      if (!fromTable || !toTable) return fail("Unknown table id");
      const fromBounds = editor.getShapePageBounds(fromTable.id);
      const toBounds = editor.getShapePageBounds(toTable.id);
      let fromSide: "left" | "right" | "center" = "center";
      let toSide: "left" | "right" | "center" = "center";
      if (fromBounds && toBounds) {
        const dx = toBounds.center.x - fromBounds.center.x;
        if (Math.abs(dx) > 40) {
          fromSide = dx > 0 ? "right" : "left";
          toSide = dx > 0 ? "left" : "right";
        }
      }
      return createArrowBetween(
        editor,
        resolveNewId(idMap, input.id),
        { id: fromTable.id, anchor: rowAnchor(fromTable, input.fromColumnName, fromSide) },
        { id: toTable.id, anchor: rowAnchor(toTable, input.toColumnName, toSide) }
      );
    }

    default:
      return fail(`Unknown canvas tool: ${toolName}`);
  }
}

type ColumnInput =
  | { name: string; dataType: string; isPK: boolean; isFK: boolean }
  | { columnName: string; name?: string; dataType?: string; isPK?: boolean; isFK?: boolean };

function columnRows(
  rows: EntityRow[],
  toolName: string,
  input: ColumnInput
): EntityRow[] | null {
  if (!("columnName" in input)) return [...rows, newRow(input)];
  if (!rows.some((r) => r.name === input.columnName)) return null;
  if (toolName === "removeColumn") return rows.filter((r) => r.name !== input.columnName);

  const { columnName, ...changes } = input;
  const defined = Object.fromEntries(
    Object.entries(changes).filter(([, value]) => value !== undefined)
  );
  return rows.map((r) => (r.name === columnName ? { ...r, ...defined } : r));
}
