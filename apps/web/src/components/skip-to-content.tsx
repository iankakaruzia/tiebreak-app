"use client";

import { usePathname } from "next/navigation";

import { MAIN_CONTENT } from "./main-content";

export function SkipToContent() {
  const landingRendersItsOwn = usePathname() === "/";
  if (landingRendersItsOwn) return null;

  return (
    <a
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-10 focus:rounded-full focus:bg-card focus:px-4 focus:py-3 focus:font-body focus:font-bold focus:text-cocoa"
      href={`#${MAIN_CONTENT.id}`}
    >
      Skip to content
    </a>
  );
}
