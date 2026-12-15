import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils";

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "secondary" | "outline" | "destructive" | "success";
  asChild?: boolean;
}

const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, variant = "default", asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "span";

    const variantClasses = {
      default: "border border-input bg-primary px2.5 py0.5 text-xs font-medium transition-colors hover:bg-primary/80",
      secondary: "border border-input bg-secondary px2.5 py0.5 text-xs font-medium transition-colors hover:bg-secondary/80",
      outline: "border border-border bg-background px2.5 py0.5 text-xs font-medium transition-colors hover:bg-accent",
      destructive: "border border-destructive bg-destructive px2.5 py0.5 text-xs font-medium text-destructive-foreground transition-colors hover:bg-destructive/80",
      success: "border border-success bg-success px2.5 py0.5 text-xs font-medium text-success-foreground transition-colors hover:bg-success/80",
    };

    return (
      <Comp
        className={cn(
          "inline-flex items-center justify-center rounded-md border",
          variantClasses[variant],
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Badge.displayName = "Badge";

export { Badge };