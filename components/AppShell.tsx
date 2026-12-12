"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { UpgradeDialogProvider } from "@/components/UpgradeDialog";

function AppShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isFullScreenRoute =
    pathname?.startsWith("/workspace/") || pathname?.startsWith("/shared/");

  if (isFullScreenRoute) {
    return <UpgradeDialogProvider>{children}</UpgradeDialogProvider>;
  }

  return (
    <UpgradeDialogProvider>
      <SiteHeader />
      <div className="flex flex-1 flex-col pt-16 sm:pt-18">{children}</div>
    </UpgradeDialogProvider>
  );
}

// Wraps usePathname() in Suspense for Next.js 16 Cache Components compatibility.
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <UpgradeDialogProvider>
          <div className="flex flex-1 flex-col">{children}</div>
        </UpgradeDialogProvider>
      }
    >
      <AppShellInner>{children}</AppShellInner>
    </Suspense>
  );
}
