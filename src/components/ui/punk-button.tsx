import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const punkButtonStyles = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 px-5 py-3 font-display text-[11px] font-bold uppercase tracking-[0.08em] transition-all duration-200 disabled:pointer-events-none disabled:opacity-45 clip-punk active:translate-y-0.5",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:bg-primary/85 hover:shadow-[var(--shadow-neon)]",
        secondary: "bg-secondary text-secondary-foreground border border-border hover:bg-accent",
        acid: "bg-acid text-acid-foreground hover:bg-acid/85 hover:shadow-[var(--shadow-acid)]",
        outline: "border border-primary/60 bg-background/40 text-foreground hover:bg-primary hover:text-primary-foreground",
        ghost: "text-muted-foreground hover:bg-secondary hover:text-foreground",
      },
      size: {
        default: "min-h-11",
        lg: "min-h-14 px-7 text-xs",
        sm: "min-h-9 px-3 py-2 text-[9px]",
      },
    },
    defaultVariants: { variant: "primary", size: "default" },
  },
);

type PunkButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof punkButtonStyles>;

export function PunkButton({ className, variant, size, type = "button", ...props }: PunkButtonProps) {
  return <button type={type} className={cn(punkButtonStyles({ variant, size }), className)} {...props} />;
}
