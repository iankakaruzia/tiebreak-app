"use client";

import { usePathname } from "next/navigation";

import { MAIN_CONTENT } from "./main-content";

// The layout renders this outside every Suspense boundary: a streamed boundary
// can still be hidden when the first Tab arrives. The landing page has its own.
export function SkipToContent() {
  if (usePathname() === "/") return null;

  return (
    <a
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-10 focus:rounded-full focus:bg-card focus:px-4 focus:py-3 focus:font-body focus:font-bold focus:text-cocoa"
      href={`#${MAIN_CONTENT.id}`}
    >
      Skip to content
    </a>
  );
}
