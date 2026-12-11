import { useState } from "react";
import { useEditor, useIsEditing } from "tldraw";
import {
  HEADER_HEIGHT,
  ROW_HEIGHT,
  getTableHeight,
  newRow,
  type EntityRow,
  type EntityTableShape,
} from "@/components/EntityTable/EntityTableShape";

export function EntityTableComponent({ shape }: { shape: EntityTableShape }) {
  const editor = useEditor();
  const isEditing = useIsEditing(shape.id);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const { rows, tableName, w } = shape.props;
  const height = getTableHeight(rows.length);

  const updateShape = (props: Partial<EntityTableShape["props"]>) =>
    editor.updateShape({ id: shape.id, type: "entity-table", props });
  const setRows = (next: EntityRow[]) =>
    updateShape({ rows: next, h: getTableHeight(next.length) });
  const updateRow = (rowId: string, patch: Partial<EntityRow>) =>
    setRows(rows.map((r) => (r.id === rowId ? { ...r, ...patch } : r)));

  const addRow = () => {
    const row = newRow();
    setRows([...rows, row]);
    setEditingRowId(row.id);
  };

  return (
    <div
      style={{ width: w, height, pointerEvents: "auto" }}
      className="relative text-left shadow-sm"
      onPointerDown={(e) => isEditing && e.stopPropagation()}
    >
      <div className="h-full overflow-hidden rounded-md border border-[#d6d6d4] bg-white">
        <div
          style={{ height: HEADER_HEIGHT }}
          className="flex items-center bg-[#f5f5f4] border-b border-[#e2e2e0] px-2.5 font-mono text-xs font-semibold text-[#111111]"
        >
          {isEditing ? (
            <input
              value={tableName}
              onChange={(e) => updateShape({ tableName: e.target.value })}
              className="w-full bg-transparent outline-none"
              autoFocus
            />
          ) : (
            tableName
          )}
        </div>

        {rows.map((row) => {
          const isEditingRow = isEditing && editingRowId === row.id;
          const doneOnEnter = (e: React.KeyboardEvent) =>
            e.key === "Enter" && setEditingRowId(null);
          return (
            <div
              key={row.id}
              style={{ height: ROW_HEIGHT }}
              className="flex items-center gap-1.5 border-t border-[#f0f0ee] px-2.5 text-xs text-[#111111]"
              onDoubleClick={() => isEditing && setEditingRowId(row.id)}
            >
              <KeyBadge
                label="PK"
                on={row.isPK}
                editing={isEditingRow}
                onToggle={() => updateRow(row.id, { isPK: !row.isPK })}
              />
              <KeyBadge
                label="FK"
                on={row.isFK}
                editing={isEditingRow}
                onToggle={() => updateRow(row.id, { isFK: !row.isFK })}
              />

              {isEditingRow ? (
                <>
                  <input
                    value={row.name}
                    onChange={(e) => updateRow(row.id, { name: e.target.value })}
                    onKeyDown={doneOnEnter}
                    className="min-w-0 flex-1 bg-transparent outline-none"
                    placeholder="column_name"
                    autoFocus
                  />
                  <input
                    value={row.dataType}
                    onChange={(e) => updateRow(row.id, { dataType: e.target.value })}
                    onKeyDown={doneOnEnter}
                    className="w-24 shrink-0 bg-transparent text-right font-mono text-[11px] text-[#6b6b6a] outline-none"
                    placeholder="type"
                  />
                  <button
                    onClick={() => setEditingRowId(null)}
                    title="Done editing row"
                    className="text-[#6b6b6a] hover:text-[#111111]"
                  >
                    ✓
                  </button>
                  <button
                    onClick={() => setRows(rows.filter((r) => r.id !== row.id))}
                    title="Remove row"
                    className="text-[#6b6b6a] hover:text-destructive"
                  >
                    ×
                  </button>
                </>
              ) : (
                <>
                  <span
                    className={`flex-1 truncate font-mono text-[11px] ${
                      row.name ? "text-[#111111]" : "italic text-[#8e8e8c]"
                    }`}
                  >
                    {row.name || "unnamed column"}
                  </span>
                  <span className="font-mono text-[10px] text-[#6b6b6a]">
                    {row.dataType}
                  </span>
                </>
              )}
            </div>
          );
        })}
      </div>

      {isEditing && (
        <button
          onClick={addRow}
          className="absolute inset-x-0 top-full mt-1 rounded-md border border-[#d6d6d4] bg-white py-1 font-mono text-[11px] text-[#6b6b6a] shadow-sm hover:bg-[#f5f5f4] hover:text-[#111111]"
        >
          + Add row
        </button>
      )}
    </div>
  );
}

function KeyBadge({
  label,
  on,
  editing,
  onToggle,
}: {
  label: "PK" | "FK";
  on: boolean;
  editing: boolean;
  onToggle: () => void;
}) {
  const color =
    label === "PK"
      ? "bg-[#111111] text-white"
      : "bg-[#ececea] text-[#111111] border border-[#d6d6d4]";
  if (!editing) {
    return on ? (
      <span className={`rounded px-1 text-[9px] font-mono font-semibold ${color}`}>
        {label}
      </span>
    ) : null;
  }
  return (
    <button
      onClick={onToggle}
      title={label === "PK" ? "Toggle primary key" : "Toggle foreign key"}
      className={`rounded px-1 text-[9px] font-mono font-semibold ${
        on ? color : "text-[#a3a3a0] hover:text-[#111111]"
      }`}
    >
      {label}
    </button>
  );
}
