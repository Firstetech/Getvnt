import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

type Variant = "primary" | "secondary" | "soft";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-heading font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple/40 focus-visible:ring-offset-2";

const variants: Record<Variant, string> = {
  primary:
    "bg-purple px-6 py-3 text-sm text-purple-foreground shadow-lg shadow-purple/25 hover:-translate-y-0.5 hover:bg-purple/90 hover:shadow-xl",
  secondary:
    "border border-slate-200 bg-white px-6 py-3 text-sm text-slate-700 shadow-sm hover:-translate-y-0.5 hover:border-purple/30 hover:text-purple hover:shadow-md",
  soft:
    "bg-purple/10 px-4 py-2 text-sm text-purple hover:bg-purple/20",
};

export function ActionLink({
  href,
  children,
  variant = "primary",
  withArrow = false,
  className = "",
}: {
  href: string;
  children: ReactNode;
  variant?: Variant;
  withArrow?: boolean;
  className?: string;
}) {
  return (
    <Link href={href} className={`${base} ${variants[variant]} ${className}`}>
      {children}
      {withArrow && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
    </Link>
  );
}
