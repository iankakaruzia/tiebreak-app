import { cn } from "@tiebreak-app/ui/lib/utils";
import type * as React from "react";

function Wordmark({ className, ...props }: React.ComponentProps<"a">) {
  return (
    <a
      aria-label="Tiebreak home"
      className={cn(
        "inline-flex items-center gap-2 font-display font-extrabold text-cocoa text-xl no-underline",
        className,
      )}
      href="/"
      {...props}
    >
      <svg
        aria-hidden="true"
        className="size-7 shrink-0"
        fill="none"
        viewBox="0 0 28 28"
      >
        <circle cx="14" cy="14" r="11.75" fill="var(--color-cocoa)" />
        <path
          d="m8.5 14.25 3.6 3.6 7.4-7.7"
          stroke="var(--color-cream-bright)"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.8"
        />
      </svg>
      <span>Tiebreak</span>
    </a>
  );
}

export { Wordmark };
