"use client";

import { buttonVariants } from "@tiebreak-app/ui/components/button";
import { Wordmark } from "@tiebreak-app/ui/components/wordmark";
import { cn } from "@tiebreak-app/ui/lib/utils";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import UserMenu from "./user-menu";

export default function Header() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  if (
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/polls/new" ||
    pathname.startsWith("/p/")
  ) {
    return null;
  }

  if (pathname === "/dashboard" && searchParams.get("guest") !== "1") {
    return (
      <header className="min-h-[var(--nav-height)] bg-cream px-5 sm:px-8">
        <div className="mx-auto flex min-h-[var(--nav-height)] w-full max-w-page items-center gap-5">
          <Wordmark markClassName="fill-cocoa stroke-cocoa" />
          <nav
            aria-label="Dashboard"
            className="hidden items-center gap-1.5 sm:flex"
          >
            <Link
              aria-current="page"
              className="inline-flex min-h-11 items-center rounded-full bg-cream-deep px-4 font-body font-bold text-sm"
              href="/dashboard"
            >
              My polls
            </Link>
            <a
              className="inline-flex min-h-11 items-center rounded-full px-4 font-body font-bold text-cocoa-soft text-sm hover:bg-cream-deep"
              href="#settled"
            >
              Closed
            </a>
          </nav>
          <div className="ml-auto flex items-center gap-3">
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
            <UserMenu />
          </div>
        </div>
      </header>
    );
  }

  if (pathname === "/dashboard" && searchParams.get("guest") === "1") {
    return null;
  }

  const links = [
    { to: "/", label: "Home" },
    { to: "/dashboard", label: "Dashboard" },
  ] as const;

  return (
    <div>
      <div className="flex flex-row items-center justify-between px-2 py-1">
        <nav className="flex gap-4 text-lg">
          {links.map(({ to, label }) => {
            return (
              <Link
                className="inline-flex min-h-11 items-center rounded-full px-2 py-2"
                key={to}
                href={to}
              >
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-2">
          <UserMenu />
        </div>
      </div>
      <hr />
    </div>
  );
}
