import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "group/button press relative inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-transparent bg-clip-padding text-[15px] font-semibold whitespace-nowrap outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-45 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-[color-mix(in_srgb,var(--primary),black_12%)]",
        outline: "border-input bg-card text-foreground hover:bg-muted aria-expanded:bg-muted",
        secondary: "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_srgb,var(--secondary),var(--primary)_10%)]",
        ghost: "text-foreground hover:bg-muted aria-expanded:bg-muted",
        destructive: "border-input bg-card text-bad hover:bg-bad-soft",
        danger: "bg-bad text-white hover:bg-[color-mix(in_srgb,var(--bad),black_12%)]",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-4",
        sm: "h-9 px-3 text-sm after:absolute after:-inset-1 [&_svg:not([class*='size-'])]:size-4",
        xs: "h-7 px-2 text-[13px] after:absolute after:-inset-2",
        lg: "h-12 px-5 text-base",
        xl: "h-14 rounded-xl px-5 text-[17px]",
        icon: "size-11",
        "icon-xs": "size-7 after:absolute after:-inset-2",
        "icon-sm": "size-9 after:absolute after:-inset-1",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      {...(asChild ? {} : { type: "button" as const })}
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
