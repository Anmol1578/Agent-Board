import React, { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Block } from "@blocknote/core";
import type { TLEditorSnapshot } from "tldraw";
import { prisma } from "@/lib/prisma";
import { canAccessWorkspace } from "@/lib/workspace-access";
import { Button } from "@/components/ui/button";
import { EditableWorkspaceName } from "./_components/EditableWorkspaceName";
import { DocEditor } from "@/components/DocEditorLoader";
import { CanvasEditor } from "./_components/CanvasEditor";
import { AgentToggleButton } from "./_components/AgentToggleButton";
import { ShareDialog } from "./_components/ShareDialog";
import { getEntitlements, workspaceOwnerId, workspaceOwnerSelect } from "@/lib/billing";
import { PlanButton } from "@/components/PlanButton";
import { WorkspaceEditorsProvider } from "@/components/WorkspaceEditorsContext";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";

type ViewMode = "doc" | "canvas" | "both";

function parseViewMode(value: string | string[] | undefined): ViewMode {
  return value === "doc" || value === "canvas" ? value : "both";
}

async function WorkspaceContent({
  params,
  searchParams,
}: PageProps<"/workspace/[id]">) {
  const { id } = await params;
  const { view: viewParam, prompt } = await searchParams;
  const view = parseViewMode(viewParam);

  if (!(await canAccessWorkspace(id))) notFound();

  const workspace = await prisma.workspace.findUnique({
    where: { id },
    select: {
      name: true,
      shareToken: true,
      ...workspaceOwnerSelect,
      doc: { select: { content: true, yjsState: true } },
      canvas: { select: { content: true } },
    },
  });
  if (!workspace) notFound();
  const entitlements = await getEntitlements(workspaceOwnerId(workspace));

  const showDoc = view === "doc" || view === "both";
  const showCanvas = view === "canvas" || view === "both";

  return (
    <WorkspaceEditorsProvider>
      <div className="flex h-dvh flex-col overflow-hidden bg-[#f5f5f4]">
        <header className="flex flex-wrap sm:flex-nowrap min-h-14 shrink-0 items-center justify-between gap-2 border-b border-[#e2e2e0] bg-white px-3 sm:px-4 py-2 sm:py-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <Link
              href="/dashboard"
              className="flex size-8 shrink-0 items-center justify-center rounded-md transition-opacity hover:opacity-80"
            >
              <Image
                src="/brand/logo-icon.png"
                alt="Back to dashboard"
                width={24}
                height={24}
                className="h-6 w-auto rounded-sm"
              />
            </Link>
            <div className="min-w-0 truncate">
              <EditableWorkspaceName workspaceId={id} initialName={workspace.name} />
            </div>
          </div>

          <div className="order-3 sm:order-2 w-full sm:w-auto flex items-center justify-center gap-1 rounded-lg border border-[#e2e2e0] bg-[#f5f5f4] p-1">
            {(["doc", "both", "canvas"] as const).map((mode) => (
              <Button
                key={mode}
                asChild
                variant={view === mode ? "default" : "ghost"}
                size="sm"
                className={`capitalize h-7 flex-1 sm:flex-none px-3 text-xs ${
                  view === mode
                    ? "bg-[#111111] text-white hover:bg-[#2a2a2a]"
                    : "text-[#6b6b6a] hover:text-[#111111]"
                }`}
              >
                <Link
                  href={mode === "both" ? `/workspace/${id}` : `/workspace/${id}?view=${mode}`}
                >
                  {mode === "doc" ? "Document" : mode}
                </Link>
              </Button>
            ))}
          </div>

          <div className="order-2 sm:order-3 flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden md:flex items-center">
              <PlanButton upgradeOnlyWhenOut />
            </div>
            <ShareDialog
              workspaceId={id}
              workspaceName={workspace.name}
              initialShareToken={workspace.shareToken}
              canShare={entitlements.publicSharing}
              canExportPdf={entitlements.pdfExport}
            />
            <AgentToggleButton
              workspaceId={id}
              initialPrompt={typeof prompt === "string" ? prompt : undefined}
            />
          </div>
        </header>

        <ResizablePanelGroup
          key={view}
          orientation="horizontal"
          className="flex-1 min-h-0 flex-col! md:flex-row!"
        >
          {showDoc && (
            <ResizablePanel defaultSize={35} minSize={20}>
              <DocEditor
                key={id}
                workspaceId={id}
                initialContent={workspace.doc?.content as Block[] | null}
                initialState={
                  workspace.doc?.yjsState
                    ? Buffer.from(workspace.doc.yjsState).toString("base64")
                    : null
                }
              />
            </ResizablePanel>
          )}
          {showDoc && showCanvas && <ResizableHandle withHandle className="hidden md:flex" />}
          {showCanvas && (
            <ResizablePanel defaultSize={75} minSize={20}>
              <CanvasEditor
                workspaceId={id}
                initialSnapshot={workspace.canvas?.content as TLEditorSnapshot | null}
              />
            </ResizablePanel>
          )}
        </ResizablePanelGroup>
      </div>
    </WorkspaceEditorsProvider>
  );
}

function WorkspaceFallback() {
  return (
    <div className="flex h-dvh flex-col bg-[#f5f5f4]">
      <div className="h-14 border-b border-[#e2e2e0] bg-white px-4 flex items-center">
        <div className="h-5 w-40 rounded bg-[#e5e5e3] animate-pulse" />
      </div>
      <div className="flex-1 p-6">
        <div className="h-full rounded-xl border border-[#e2e2e0] bg-white animate-pulse" />
      </div>
    </div>
  );
}

export default function WorkspacePage(props: PageProps<"/workspace/[id]">) {
  return (
    <Suspense fallback={<WorkspaceFallback />}>
      <WorkspaceContent {...props} />
    </Suspense>
  );
}
