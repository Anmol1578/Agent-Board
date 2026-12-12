import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { KanbanSquare, Plus } from "lucide-react";
import { compareDesc } from "date-fns";
import { currentUser } from "@clerk/nextjs/server";
import { checkUser } from "@/actions/check-user";
import { prisma } from "@/lib/prisma";
import { getWorkspaceScope } from "@/lib/workspace-scope";
import { withLastActivity, workspaceCardSelect } from "@/lib/workspace-status";
import { Button } from "@/components/ui/button";
import { WorkspaceDialog } from "@/components/WorkspaceDialog";
import { RecentWorkspaces } from "./_components/RecentWorkspaces";
import { DashboardPrompt } from "./_components/DashboardPrompt";

const RECENT_COUNT = 4;

async function DashboardContent() {
  const clerkUser = await currentUser();
  if (!clerkUser) redirect("/sign-in");

  const user = await checkUser();

  let orgName = "Personal";
  let workspaces: Awaited<
    ReturnType<
      typeof prisma.workspace.findMany<{ select: typeof workspaceCardSelect }>
    >
  > = [];
  let dbUnavailable = !user;

  if (user) {
    try {
      const scope = await getWorkspaceScope(user.id);
      orgName = scope.orgName;
      workspaces = await prisma.workspace.findMany({
        where: scope.where,
        select: workspaceCardSelect,
      });
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      console.warn("Could not load dashboard workspaces:", reason);
      dbUnavailable = true;
    }
  }

  const recent = workspaces
    .map(withLastActivity)
    .sort((a, b) => compareDesc(a.lastActivity, b.lastActivity))
    .slice(0, RECENT_COUNT);

  return (
    <div className="relative flex-1 w-full bg-[#f5f5f4] px-6 py-8 md:px-10 overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-[0.18] invert bg-no-repeat bg-cover bg-center"
        style={{
          backgroundImage: "url('/textures/topo.svg')",
          contain: "layout paint",
          maskImage:
            "radial-gradient(ellipse at center, black 45%, transparent 95%)",
          WebkitMaskImage:
            "radial-gradient(ellipse at center, black 45%, transparent 95%)",
        }}
      />
      <div className="relative z-10">
        <DashboardPrompt />

        <section className="mx-auto max-w-6xl">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#6b6b6a]">
              {orgName}
            </p>
            <h2 className="font-heading text-lg font-semibold text-[#111111]">
              Recent workspaces
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {workspaces.length > 0 && (
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="gap-1.5 text-[#6b6b6a] hover:text-[#111111]"
              >
                <Link href="/workspaces">
                  <KanbanSquare className="size-4" />
                  View board ({workspaces.length})
                </Link>
              </Button>
            )}
            <WorkspaceDialog
              trigger={
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 border-[#dcdcd9] bg-white text-[#111111] hover:bg-[#f0f0ee]"
                >
                  <Plus className="size-4" />
                  New workspace
                </Button>
              }
            />
          </div>
        </div>

        {dbUnavailable ? (
          <div className="rounded-xl border border-dashed border-[#dcdcd9] bg-white p-6 text-center font-mono text-xs text-[#6b6b6a]">
            Database connection unavailable — check `DATABASE_URL` in `.env` or resume your Supabase project to load saved workspaces.
          </div>
        ) : workspaces.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#dcdcd9] bg-white py-10 text-center text-sm text-[#6b6b6a]">
            No workspaces yet. Describe what you want to plan above to start one.
          </p>
        ) : (
          <RecentWorkspaces workspaces={recent} />
        )}
        </section>
      </div>
    </div>
  );
}

function DashboardFallback() {
  return (
    <div className="flex-1 w-full bg-[#f5f5f4] px-6 py-8 md:px-10">
      <div className="mx-auto max-w-4xl py-8 animate-pulse">
        <div className="mx-auto h-9 w-72 rounded bg-[#e5e5e3] mb-3" />
        <div className="mx-auto h-4 w-80 rounded bg-[#e5e5e3] mb-8" />
        <div className="mx-auto h-28 max-w-3xl rounded-2xl border border-[#dcdcd9] bg-white" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <DashboardContent />
    </Suspense>
  );
}
