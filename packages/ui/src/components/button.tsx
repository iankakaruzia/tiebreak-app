import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cn } from "@tiebreak-app/ui/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

const buttonVariants = cva(
  "group/button inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-full border-(--border-card) border-cocoa bg-clip-padding font-display font-extrabold text-base outline-none transition-[background-color] duration-150 ease-out active:not-aria-[haspopup]:translate-y-[1.5px] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60 [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-tangerine-deep text-cream-bright shadow-press-tangerine hover:bg-tangerine-hover active:shadow-none",
        outline:
          "bg-card text-cocoa hover:bg-cream-deep aria-expanded:bg-cream-deep",
        secondary:
          "border-transparent bg-cream-deep text-cocoa hover:bg-cream-edge aria-expanded:bg-cream-deep",
        ghost:
          "border-transparent bg-transparent text-cocoa hover:bg-cream-deep",
        destructive: "bg-card text-cocoa hover:bg-cream-deep",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default:
          "min-h-11 gap-2 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        xs: "min-h-9 gap-1 rounded-full px-3 text-xs",
        sm: "min-h-11 gap-1.5 px-3.5 text-sm",
        lg: "min-h-14 gap-2 px-8 text-md",
        icon: "size-11",
        "icon-xs": "size-9 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-10",
        "icon-lg": "size-14",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
