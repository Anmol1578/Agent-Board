import Image from "next/image";
import Link from "next/link";
import { LayoutGrid } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { WorkspaceStatus } from "@/lib/generated/prisma/enums";
import { statusTitle } from "@/lib/workspace-status";

export type WorkspaceCardData = {
  id: string;
  name: string;
  description: string | null;
  status: WorkspaceStatus;
  lastActivity: Date;
  creator: { name: string | null; imageUrl: string | null };
};

export function WorkspaceCard({
  workspace,
  showStatus = false,
  highlighted = false,
  actions,
}: {
  workspace: WorkspaceCardData;
  showStatus?: boolean;
  highlighted?: boolean;
  actions?: React.ReactNode;
}) {
  return (
    <div
      className={`group relative flex h-36 flex-col gap-1 rounded-lg bg-white p-3.5 border transition-all hover:border-[#111111] ${
        highlighted ? "shadow-md border-[#111111]" : "border-[#dcdcd9] shadow-2xs"
      }`}
    >
      <Link
        href={`/workspace/${workspace.id}`}
        draggable={false}
        className="line-clamp-2 pr-7 text-sm leading-snug font-semibold text-[#111111] after:absolute after:inset-0"
      >
        {workspace.name}
      </Link>
      {workspace.description && (
        <p className="line-clamp-2 text-xs leading-relaxed text-[#6b6b6a]">
          {workspace.description}
        </p>
      )}

      <div className="mt-auto flex items-center justify-between gap-2 font-mono text-[11px] text-[#6b6b6a]">
        <span className="flex min-w-0 items-center gap-1.5" suppressHydrationWarning>
          <LayoutGrid className="size-3.5 shrink-0 text-[#111111]" />
          <span className="truncate" suppressHydrationWarning>
            {showStatus && `${statusTitle(workspace.status)} · `}
            {formatDistanceToNow(workspace.lastActivity, { addSuffix: true })}
          </span>
        </span>
        <CreatorAvatar creator={workspace.creator} />
      </div>

      {actions}
    </div>
  );
}

function CreatorAvatar({ creator }: { creator: WorkspaceCardData["creator"] }) {
  const name = creator.name ?? "Unknown";
  return creator.imageUrl ? (
    <Image
      src={creator.imageUrl}
      alt={name}
      title={name}
      width={20}
      height={20}
      className="size-5 shrink-0 rounded-full border border-[#e2e2e0]"
    />
  ) : (
    <span
      title={name}
      className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#111111] text-[10px] font-medium text-white"
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
