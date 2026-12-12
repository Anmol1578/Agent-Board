import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { currentUser } from "@clerk/nextjs/server";
import { checkUser } from "@/actions/check-user";
import { prisma } from "@/lib/prisma";
import { getWorkspaceScope } from "@/lib/workspace-scope";
import { withLastActivity, workspaceCardSelect } from "@/lib/workspace-status";
import { Button } from "@/components/ui/button";
import { WorkspaceDialog } from "@/components/WorkspaceDialog";
import { WorkspaceBoard } from "./_components/WorkspaceBoard";

async function WorkspacesContent() {
  const clerkUser = await currentUser();
  if (!clerkUser) redirect("/sign-in");

  const user = await checkUser();

  let orgName = "Personal";
  let workspaces: Awaited<
    ReturnType<
      typeof prisma.workspace.findMany<{
        select: typeof workspaceCardSelect & { position: true };
      }>
    >
  > = [];
  let dbUnavailable = !user;

  if (user) {
    try {
      const scope = await getWorkspaceScope(user.id);
      orgName = scope.orgName;
      workspaces = await prisma.workspace.findMany({
        where: scope.where,
        select: { ...workspaceCardSelect, position: true },
        orderBy: { position: "asc" },
      });
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      console.warn("Could not load workspaces board:", reason);
      dbUnavailable = true;
    }
  }

  return (
    <div className="relative flex-1 w-full bg-[#f5f5f4] px-6 py-8 md:px-10 overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 invert"
        style={{
          contain: "layout paint",
          maskImage:
            "radial-gradient(ellipse at center, black 45%, transparent 95%)",
          WebkitMaskImage:
            "radial-gradient(ellipse at center, black 45%, transparent 95%)",
        }}
      >
        <div
          className="absolute inset-0 bg-no-repeat bg-cover bg-center opacity-45"
          style={{ backgroundImage: "url('/textures/dot-matrix.svg')" }}
        />
        <div
          className="absolute inset-0 bg-no-repeat bg-cover bg-center opacity-[0.18]"
          style={{ backgroundImage: "url('/textures/circuit-nodes.svg')" }}
        />
        <div
          className="absolute inset-0 bg-no-repeat bg-cover bg-center opacity-[0.12]"
          style={{ backgroundImage: "url('/textures/orbital-rings.svg')" }}
        />
      </div>
      <div className="relative z-10 mx-auto max-w-7xl">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#6b6b6a]">
              {orgName}
            </p>
            <h1 className="font-heading text-2xl font-semibold text-[#111111]">
              All workspaces
            </h1>
          </div>
          <WorkspaceDialog
            trigger={
              <Button className="gap-2 bg-[#111111] text-white hover:bg-[#2a2a2a]">
                <Plus className="size-4" />
                New workspace
              </Button>
            }
          />
        </div>

        {dbUnavailable ? (
          <div className="rounded-xl border border-dashed border-[#dcdcd9] bg-white p-8 text-center font-mono text-xs text-[#6b6b6a]">
            Database connection unavailable — check `DATABASE_URL` in `.env` or resume your Supabase project to load your board.
          </div>
        ) : workspaces.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#dcdcd9] bg-white py-16 text-center text-sm text-[#6b6b6a]">
            No workspaces yet. Start one from the dashboard or with New workspace.
          </p>
        ) : (
          <WorkspaceBoard workspaces={workspaces.map(withLastActivity)} />
        )}
      </div>
    </div>
  );
}

function WorkspacesFallback() {
  return (
    <div className="flex-1 w-full bg-[#f5f5f4] px-6 py-8 md:px-10">
      <div className="mx-auto max-w-7xl animate-pulse">
        <div className="h-7 w-48 rounded bg-[#e5e5e3] mb-6" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-56 rounded-xl border border-[#e2e2e0] bg-[#fafaf9]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function WorkspacesPage() {
  return (
    <Suspense fallback={<WorkspacesFallback />}>
      <WorkspacesContent />
    </Suspense>
  );
}
