import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "call" | "solid" | "outline" | "quiet" | "onDark";
type Size = "md" | "lg" | "xl";

const base =
  "inline-flex select-none items-center justify-center gap-2.5 rounded-full font-semibold " +
  "transition-[transform,background-color,box-shadow,color,border-color] duration-200 ease-out " +
  "hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] " +
  "disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  // Kumkum is kept for the one action the product exists for: calling.
  call: "bg-kumkum text-white shadow-[0_10px_24px_-10px_rgb(191_53_32/0.7)] hover:bg-kumkum-deep hover:shadow-[0_16px_30px_-12px_rgb(191_53_32/0.75)]",
  solid:
    "bg-ink text-paper shadow-[0_10px_24px_-12px_rgb(42_33_27/0.6)] hover:bg-[#3a2f27]",
  outline:
    "border-[1.5px] border-ink/20 bg-card/70 text-ink hover:border-ink/45 hover:bg-card",
  quiet: "text-ink-soft hover:bg-ink/5 hover:text-ink",
  onDark:
    "bg-marigold text-ink shadow-[0_10px_24px_-10px_rgb(0_0_0/0.45)] hover:bg-[#ffb631]",
};

const sizes: Record<Size, string> = {
  md: "h-11 px-5 text-[0.95rem]",
  lg: "h-13 px-7 text-base",
  xl: "h-16 px-9 text-lg",
};

interface Common {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
  className?: string;
}

export function Button({
  variant = "solid",
  size = "md",
  className = "",
  children,
  ...props
}: Common & Omit<ComponentProps<"button">, "className" | "children">) {
  return (
    <button
      type="button"
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = "solid",
  size = "md",
  className = "",
  children,
  href,
  ...props
}: Common & Omit<ComponentProps<typeof Link>, "className" | "children">) {
  return (
    <Link
      href={href}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </Link>
  );
}
