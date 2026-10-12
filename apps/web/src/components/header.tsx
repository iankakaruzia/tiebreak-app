"use client";

import { buttonVariants } from "@tiebreak-app/ui/components/button";
import { Wordmark } from "@tiebreak-app/ui/components/wordmark";
import { cn } from "@tiebreak-app/ui/lib/utils";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import UserMenu from "./user-menu";

const navLink =
  "min-h-11 items-center rounded-full px-4 font-body font-bold text-sm";

export default function Header() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const onDashboard =
    pathname === "/dashboard" && searchParams.get("guest") !== "1";
  if (!onDashboard && !pathname.startsWith("/polls/")) return null;

  return (
    <header className="min-h-[var(--nav-height)] bg-cream px-4 sm:px-8">
      <div className="mx-auto flex min-h-[var(--nav-height)] w-full max-w-page flex-wrap items-center gap-x-2 gap-y-1 py-2 sm:gap-x-5">
        <Wordmark markClassName="fill-cocoa stroke-cocoa" />
        <nav
          aria-label="Dashboard"
          // My polls is the way back from a poll, so only the dashboard hides it on phones.
          className={cn(
            "items-center gap-1.5",
            onDashboard ? "hidden sm:flex" : "flex",
          )}
        >
          <Link
            aria-current={onDashboard ? "page" : undefined}
            className={cn(
              navLink,
              "inline-flex",
              onDashboard
                ? "bg-cream-deep"
                : "text-cocoa-soft hover:bg-cream-deep",
            )}
            href="/dashboard"
          >
            My polls
          </Link>
          <Link
            className={cn(
              navLink,
              "text-cocoa-soft hover:bg-cream-deep",
              onDashboard ? "inline-flex" : "hidden sm:inline-flex",
            )}
            href={onDashboard ? "#settled" : "/dashboard#settled"}
          >
            Closed
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {pathname === "/polls/new" ? null : (
            <Link
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-h-11 px-3 text-sm sm:px-5 sm:text-base",
              )}
              href="/polls/new"
            >
              <span aria-hidden="true" className="text-xl leading-none">
                +
              </span>
              New poll
            </Link>
          )}
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
