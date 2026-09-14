import { cn } from "@tiebreak-app/ui/lib/utils";
import type * as React from "react";

function PaperGrain({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div aria-hidden="true" className={cn("paper-grain", className)} {...props}>
      <svg height="100%" width="100%" xmlns="http://www.w3.org/2000/svg">
        <title>Tiebreak paper grain</title>
        <filter id="tiebreak-paper-grain">
          <feTurbulence
            baseFrequency="0.85"
            numOctaves="4"
            stitchTiles="stitch"
            type="fractalNoise"
          />
        </filter>
        <rect filter="url(#tiebreak-paper-grain)" height="100%" width="100%" />
      </svg>
    </div>
  );
}

export { PaperGrain };
