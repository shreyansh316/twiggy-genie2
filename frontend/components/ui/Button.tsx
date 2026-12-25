"use client";

import Link from "next/link";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Spinner } from "./Spinner";

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

type Variant = "primary" | "secondary" | "dark" | "ghost" | "link";
type Size = "lg" | "md" | "sm";

const base =
  "press group/btn inline-flex items-center justify-center gap-2 font-semibold select-none whitespace-nowrap " +
  "disabled:cursor-not-allowed";

const variants: Record<Variant, string> = {
  primary: "btn-g3 shadow-[0_1px_2px_rgba(26,23,20,0.08)]",
  secondary:
    "bg-transparent border-[1.5px] border-leaf text-leaf hover:bg-leaf-50 active:bg-leaf-100 " +
    "disabled:border-line-strong disabled:text-muted disabled:bg-transparent",
  dark: "bg-leaf text-rice hover:bg-leaf-700 disabled:bg-disabled-bg disabled:text-muted",
  ghost: "bg-transparent text-ink hover:bg-ink/5 active:bg-ink/8 disabled:text-muted disabled:bg-transparent",
  link: "bg-transparent text-leaf underline underline-offset-[3px] decoration-1 hover:text-chilli font-medium",
};

const sizes: Record<Size, string> = {
  lg: "h-[52px] px-6 text-base rounded-[var(--r-md)]",
  md: "h-11 px-5 text-[15px] rounded-[var(--r-md)]",
  sm: "h-9 px-3.5 text-sm rounded-[var(--r-sm)] hit-44",
};

function Arrow() {
  return (
    <ArrowRight
      size={18}
      strokeWidth={2}
      aria-hidden="true"
      className="-mr-1 transition-transform duration-[160ms] ease-[var(--ease-out)] group-hover/btn:translate-x-[3px] motion-reduce:transition-none"
    />
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  arrow?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", loading, icon, arrow, className, children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(base, variants[variant], variant !== "link" && sizes[size], className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner size={16} /> : icon}
      {children}
      {arrow && !loading && <Arrow />}
    </button>
  );
});

export function ButtonLink({
  href,
  variant = "secondary",
  size = "md",
  className,
  children,
  icon,
  arrow,
}: {
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
  icon?: ReactNode;
  arrow?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(base, variants[variant], variant !== "link" && sizes[size], className)}
    >
      {icon}
      {children}
      {arrow && <Arrow />}
    </Link>
  );
}
