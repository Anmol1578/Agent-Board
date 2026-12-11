"use client";

import { useState } from "react";
import { updateWorkspace } from "@/actions/workspace";
import { useFetch } from "@/hooks/use-fetch";

export function EditableWorkspaceName({
  workspaceId,
  initialName,
}: {
  workspaceId: string;
  initialName: string;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(initialName);
  const { fn: updateWorkspaceFn } = useFetch(updateWorkspace);

  const commit = async () => {
    setEditing(false);
    const trimmed = name.trim();
    if (!trimmed || trimmed === initialName) {
      setName(initialName);
      return;
    }
    await updateWorkspaceFn(workspaceId, trimmed);
  };

  if (editing) {
    return (
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") {
            setName(initialName);
            setEditing(false);
          }
        }}
        autoFocus
        className="rounded-md border border-[#111111] bg-white px-2 py-0.5 text-sm font-medium text-[#111111] outline-none"
      />
    );
  }

  return (
    <button
      onClick={() => setEditing(true)}
      className="rounded-md px-2 py-0.5 text-sm font-semibold text-[#111111] transition-colors hover:bg-[#f5f5f4]"
    >
      {name}
    </button>
  );
}
