"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useUser } from "@clerk/nextjs";
import {
  Tldraw,
  atom,
  computed,
  createTLCurrentUser,
  createUserId,
  getUserPreferences,
  UserRecordType,
  DefaultToolbar,
  DefaultToolbarContent,
  inlineBase64AssetStore,
  defaultShapeUtils,
  defaultBindingUtils,
  type Editor,
  type TLEditorSnapshot,
  type TLComponents,
} from "tldraw";
import { useSync, useSyncDemo } from "@tldraw/sync";
import "tldraw/tldraw.css";
import { saveCanvasContent } from "@/actions/canvas";
import type { Prisma } from "@/lib/generated/prisma/client";
import { EntityTableShapeUtil } from "@/components/EntityTable/EntityTableShapeUtil";
import { AddEntityTableButton } from "@/components/EntityTable/AddEntityTableButton";
import { snapArrowBindingToRow } from "@/components/EntityTable/snapArrowToRow";
import { useWorkspaceEditors } from "@/components/WorkspaceEditorsContext";
import { colorForUser } from "@/lib/utils";

const SAVE_DEBOUNCE_MS = 2500;
const shapeUtils = [EntityTableShapeUtil];
const SYNC_URL = process.env.NEXT_PUBLIC_TLDRAW_SYNC_URL;
const syncShapeUtils = [...defaultShapeUtils, ...shapeUtils];

type SyncOptions = {
  roomId: string;
  users?: Parameters<typeof useSyncDemo>[0]["users"];
};

const useCanvasSync = SYNC_URL
  ? ({ roomId, users }: SyncOptions) =>
      useSync({
        uri: `${SYNC_URL}/connect/${roomId}`,
        assets: inlineBase64AssetStore,
        shapeUtils: syncShapeUtils,
        bindingUtils: defaultBindingUtils,
        users,
      })
  : ({ roomId, users }: SyncOptions) => useSyncDemo({ roomId, shapeUtils, users });

const components: TLComponents = {
  StylePanel: null,
  PageMenu: null,
  MainMenu: null,
  Toolbar: () => (
    <DefaultToolbar orientation="vertical">
      <AddEntityTableButton />
      <DefaultToolbarContent />
    </DefaultToolbar>
  ),
};

export function CanvasEditor({
  workspaceId,
  initialSnapshot,
}: {
  workspaceId: string;
  initialSnapshot: TLEditorSnapshot | null;
}) {
  const saveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { setCanvasEditor } = useWorkspaceEditors();
  const { user } = useUser();

  const userId = user?.id;
  const userName = user?.fullName ?? user?.username ?? "Anonymous";
  const userImageUrl = user?.imageUrl ?? "";
  const users = useMemo(() => {
    if (!userId) return undefined;
    return {
      currentUser: atom(
        "currentUser",
        UserRecordType.create({
          id: createUserId(userId),
          name: userName,
          color: colorForUser(userId),
          imageUrl: userImageUrl,
        })
      ),
    };
  }, [userId, userName, userImageUrl]);

  const currentUser = useMemo(() => {
    if (!userId) return undefined;
    return createTLCurrentUser({
      userPreferences: computed("clerkUserPreferences", () => ({
        ...getUserPreferences(),
        id: userId,
        name: userName,
        color: colorForUser(userId),
      })),
    });
  }, [userId, userName]);

  const store = useCanvasSync({ roomId: `agent-board-${workspaceId}`, users });
  const [timedOut, setTimedOut] = useState(false);

  // If the remote sync server (e.g. demo.tldraw.xyz) is unreachable or rate-limited
  // in production, fall back to a local Postgres-backed canvas instead of staying blank.
  useEffect(() => {
    if (store.status !== "loading") return;
    const timer = setTimeout(() => setTimedOut(true), 4500);
    return () => clearTimeout(timer);
  }, [store.status]);

  const useLocalFallback = store.status === "error" || (store.status === "loading" && timedOut);

  const handleMount = (editor: Editor) => {
    setCanvasEditor(editor);
    if (initialSnapshot && editor.getCurrentPageShapeIds().size === 0) {
      editor.loadSnapshot(initialSnapshot);
    }

    const unsubDoc = editor.store.listen(
      () => {
        if (saveTimeout.current) clearTimeout(saveTimeout.current);
        saveTimeout.current = setTimeout(() => {
          saveTimeout.current = null;
          const plainSnapshot = JSON.parse(
            JSON.stringify(editor.getSnapshot())
          ) as Prisma.InputJsonValue;
          saveCanvasContent(workspaceId, plainSnapshot).catch((err) =>
            console.warn("Failed to save canvas:", err)
          );
        }, SAVE_DEBOUNCE_MS);
      },
      { source: "user", scope: "document" }
    );

    const unsubBinding = editor.store.listen(
      (entry) => {
        for (const record of Object.values(entry.changes.added)) {
          if (record.typeName === "binding" && record.type === "arrow") {
            snapArrowBindingToRow(editor, record);
          }
        }
      },
      { source: "user", scope: "all" }
    );

    return () => {
      unsubDoc();
      unsubBinding();
      if (saveTimeout.current) {
        clearTimeout(saveTimeout.current);
        saveTimeout.current = null;
      }
      setCanvasEditor(null);
    };
  };

  return (
    <div className="isolate relative h-full w-full [&_.tlui-main-toolbar--vertical]:top-4!">
      {useLocalFallback ? (
        <Tldraw
          snapshot={initialSnapshot ?? undefined}
          user={currentUser}
          onMount={handleMount}
          components={components}
          colorScheme="light"
          shapeUtils={shapeUtils}
          licenseKey={process.env.NEXT_PUBLIC_TLDRAW_LICENSE_KEY}
        />
      ) : (
        <Tldraw
          store={store}
          user={currentUser}
          onMount={handleMount}
          components={components}
          colorScheme="light"
          shapeUtils={shapeUtils}
          licenseKey={process.env.NEXT_PUBLIC_TLDRAW_LICENSE_KEY}
        />
      )}
    </div>
  );
}
