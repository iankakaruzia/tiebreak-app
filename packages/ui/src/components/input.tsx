import { Input as InputPrimitive } from "@base-ui/react/input";
import { cn } from "@tiebreak-app/ui/lib/utils";
import type * as React from "react";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-13 w-full min-w-0 rounded-md border-2 border-cocoa-faint bg-card px-4 py-2 font-body font-bold text-cocoa text-md outline-none transition-colors file:inline-flex file:h-6 file:border-0 file:bg-transparent file:font-medium file:text-cocoa file:text-xs placeholder:text-cocoa-soft disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-cream-deep disabled:opacity-60 aria-invalid:border-cocoa",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
