import { cn } from "@tiebreak-app/ui/lib/utils";
import type * as React from "react";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "field-sizing-content flex min-h-24 w-full resize-y rounded-md border-2 border-cocoa-faint bg-card px-4 py-3 font-body text-cocoa text-md outline-none transition-colors placeholder:text-cocoa-soft disabled:cursor-not-allowed disabled:bg-cream-deep disabled:opacity-60 aria-invalid:border-cocoa",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
