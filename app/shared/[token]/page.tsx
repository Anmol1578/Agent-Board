import React, { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Block } from "@blocknote/core";
import type { TLEditorSnapshot } from "tldraw";
import { prisma } from "@/lib/prisma";
import { getEntitlements, workspaceOwnerId, workspaceOwnerSelect } from "@/lib/billing";
import { Badge } from "@/components/ui/badge";
import { DocViewer } from "@/components/DocEditorLoader";
import { CanvasViewer } from "./_components/CanvasViewer";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";

export const metadata: Metadata = { robots: { index: false, follow: false } };

async function SharedContent({ params }: PageProps<"/shared/[token]">) {
  const { token } = await params;

  const workspace = await prisma.workspace.findUnique({
    where: { shareToken: token },
    select: {
      name: true,
      ...workspaceOwnerSelect,
      doc: { select: { content: true } },
      canvas: { select: { content: true } },
    },
  });
  if (!workspace) notFound();
  if (!(await getEntitlements(workspaceOwnerId(workspace))).publicSharing) notFound();

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#f5f5f4]">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-[#e2e2e0] bg-white px-4">
        <Link
          href="/"
          className="flex size-8 items-center justify-center rounded-md transition-opacity hover:opacity-80"
        >
          <Image
            src="/brand/logo-icon.png"
            alt="Agent-Board"
            width={24}
            height={24}
            className="size-6 rounded-sm"
          />
        </Link>
        <span className="text-sm font-semibold text-[#111111]">{workspace.name}</span>
        <Badge
          variant="outline"
          className="border-[#dcdcd9] bg-[#f5f5f4] font-mono text-[11px] font-normal text-[#6b6b6a]"
        >
          View only
        </Badge>
      </header>

      <ResizablePanelGroup
        orientation="horizontal"
        className="flex-1 min-h-0 flex-col! md:flex-row!"
      >
        <ResizablePanel defaultSize={40} minSize={20}>
          <div className="h-full overflow-y-auto pt-6 bg-white">
            <DocViewer content={workspace.doc?.content as Block[] | null} />
          </div>
        </ResizablePanel>
        <ResizableHandle withHandle className="hidden md:flex" />
        <ResizablePanel defaultSize={60} minSize={20}>
          <CanvasViewer snapshot={workspace.canvas?.content as TLEditorSnapshot | null} />
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}

export default function SharedPage(props: PageProps<"/shared/[token]">) {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh items-center justify-center bg-[#f5f5f4] font-mono text-xs text-[#6b6b6a]">
          Loading shared workspace...
        </div>
      }
    >
      <SharedContent {...props} />
    </Suspense>
  );
}
