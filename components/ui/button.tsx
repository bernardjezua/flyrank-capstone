import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

// Buttons are pills (rounded-full); form fields use rounded-lg. One set of heights everywhere.
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-full border bg-clip-padding text-sm font-semibold transition-[color,background-color,border-color,box-shadow,translate] duration-200 select-none active:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-md",
        highlight:
          "border-transparent bg-highlight text-highlight-foreground hover:-translate-y-0.5 hover:bg-highlight/90 hover:shadow-md",
        outline:
          "border-border bg-card text-card-foreground shadow-sm hover:-translate-y-0.5 hover:bg-accent hover:shadow-md",
        "outline-dark":
          "border-primary-foreground/60 bg-transparent text-primary-foreground hover:-translate-y-0.5 hover:bg-primary-foreground/10",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-accent",
        ghost:
          "border-transparent hover:bg-accent hover:text-accent-foreground",
        destructive:
          "border-destructive bg-card text-destructive hover:bg-destructive/10",
        link:
          "border-transparent text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-5",
        sm: "h-9 px-4 text-[0.8125rem]",
        lg: "h-12 px-7 text-base",
        wrap: "min-h-11 px-5 py-2 text-left",
        icon: "size-11",
        "icon-sm": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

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
  )
}

export { Button, buttonVariants }
