"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** A small dot that pulses beside a link while its page is on the way. */
function Pending() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      className={`size-1.5 rounded-full bg-marigold transition-opacity duration-200 ${pending ? "animate-pulse opacity-100" : "opacity-0"}`}
    />
  );
}

export function NavLink({
  href,
  children,
  onDark = false,
  exact = false,
}: {
  href: string;
  children: ReactNode;
  onDark?: boolean;
  /** Mark it only on its own page, not on pages beneath it. */
  exact?: boolean;
}) {
  const pathname = usePathname();
  const active = pathname === href || (!exact && pathname.startsWith(`${href}/`));
  const idle = onDark
    ? "text-paper/75 hover:text-paper"
    : "text-ink-soft hover:text-ink";
  const current = onDark ? "text-paper" : "text-ink";
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`group relative inline-flex items-center gap-1 py-2 text-sm font-medium transition-colors sm:gap-1.5 sm:text-[0.95rem] ${active ? current : idle}`}
    >
      {children}
      <Pending />
      <span
        aria-hidden="true"
        className={`absolute inset-x-0 bottom-0.5 h-[2px] origin-left rounded-full bg-marigold transition-transform duration-300 ${active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`}
      />
    </Link>
  );
}
