import { cn } from "@tiebreak-app/ui/lib/utils";
import type * as React from "react";

type WordmarkProps = React.ComponentProps<"a"> & {
  markClassName?: string;
};

function Wordmark({ className, markClassName, ...props }: WordmarkProps) {
  return (
    <a
      aria-label="Tiebreak home"
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-full px-1 py-2 font-display font-extrabold text-cocoa text-xl no-underline",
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
        <circle
          className={cn("fill-cocoa stroke-cocoa", markClassName)}
          cx="14"
          cy="14"
          r="11.75"
          strokeWidth="2.4"
        />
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
