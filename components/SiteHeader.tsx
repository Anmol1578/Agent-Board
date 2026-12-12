
import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Show,
  SignInButton,
  SignUpButton,
  UserButton,
  OrganizationSwitcher,
  useAuth,
} from "@clerk/nextjs";

import { Button } from "@/components/ui/button";
import { PlanButton } from "@/components/PlanButton";

export function SiteHeader() {
  const pathname = usePathname();
  const { isSignedIn } = useAuth();
  const isLandingPage = pathname === "/";

  return (
    <header className="fixed inset-x-0 top-0 z-20 flex h-16 sm:h-18 items-center justify-between gap-2 border-b border-border bg-white sm:bg-white/95 px-3 sm:px-6 md:px-10 sm:backdrop-blur-md">
      <Link
        href={isSignedIn && !isLandingPage ? "/dashboard" : "/"}
        className="flex items-center shrink-0"
      >
        <Image
          src="/brand/logo-navbar.png"
          alt="Agent-Board"
          width={314}
          height={160}
          className="h-10 sm:h-14 w-auto"
          priority
        />
      </Link>

      {isLandingPage && (
        <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
          <Link href="#top" className="transition-colors hover:text-foreground">
            Workspace
          </Link>
          <Link href="#how-it-works" className="transition-colors hover:text-foreground">
            How it works
          </Link>
          <Link href="#pricing" className="transition-colors hover:text-foreground">
            Pricing
          </Link>
        </nav>
      )}

      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        <Show when="signed-out">
          <SignInButton mode="modal">
            <Button variant="ghost" size="sm" className="px-2 sm:px-3 text-xs sm:text-sm">
              Sign in
            </Button>
          </SignInButton>

          <SignUpButton mode="modal">
            <Button size="sm" className="px-2.5 sm:px-3.5 text-xs sm:text-sm">
              Get started
            </Button>
          </SignUpButton>
        </Show>

        <Show when="signed-in">
          <div className="hidden md:flex items-center">
            <PlanButton />
          </div>

          <div className="hidden sm:flex items-center">
            <OrganizationSwitcher
              afterCreateOrganizationUrl="/dashboard"
              afterSelectOrganizationUrl="/dashboard"
            />
          </div>

          {isLandingPage && (
            <Button asChild size="sm" className="px-2.5 sm:px-3.5 text-xs sm:text-sm">
              <Link href="/dashboard">Dashboard</Link>
            </Button>
          )}

          <UserButton />
        </Show>
      </div>
    </header>
  );
}

export default SiteHeader;
