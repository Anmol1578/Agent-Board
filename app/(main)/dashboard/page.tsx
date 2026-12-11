import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { currentUser } from "@clerk/nextjs/server";
import { checkUser } from "@/actions/check-user";

async function DashboardContent() {
  const clerkUser = await currentUser();

  if (!clerkUser) {
    redirect("/sign-in");
  }

  const dbUser = await checkUser();
  const displayName =
    dbUser?.name ??
    (`${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim() || null);
  const displayEmail =
    dbUser?.email ?? clerkUser.emailAddresses[0]?.emailAddress ?? "";

  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-6 md:px-10 py-10">
      <div className="rounded-xl border border-[#dcdcd9] bg-white p-6 sm:p-8 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e5e5e3] pb-5 mb-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#6b6b6a] mb-1">
              Workspace Dashboard
            </p>
            <h1 className="font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-[#111111]">
              Welcome{displayName ? `, ${displayName}` : ""}
            </h1>
          </div>
          {displayEmail && (
            <span className="inline-flex items-center rounded-md border border-[#e2e2e0] bg-[#f5f5f4] px-3 py-1 font-mono text-xs text-[#111111] self-start sm:self-auto">
              {displayEmail}
            </span>
          )}
        </div>

        {!dbUser ? (
          <div className="rounded-lg border border-[#e2e2e0] bg-[#fafaf9] p-4 text-xs font-mono text-[#6b6b6a]">
            Database connection unavailable — check `DATABASE_URL` in `.env` or resume your Supabase project to load saved workspaces.
          </div>
        ) : (
          <p className="text-sm text-[#6b6b6a]">
            Your Agent-Board workspaces are ready.
          </p>
        )}
      </div>
    </main>
  );
}

function DashboardFallback() {
  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-6 md:px-10 py-10">
      <div className="rounded-xl border border-[#dcdcd9] bg-white p-6 sm:p-8 animate-pulse">
        <div className="h-4 w-32 rounded bg-[#e5e5e3] mb-3" />
        <div className="h-7 w-56 rounded bg-[#e5e5e3] mb-6" />
        <div className="h-4 w-72 rounded bg-[#f0f0ee]" />
      </div>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <DashboardContent />
    </Suspense>
  );
}
