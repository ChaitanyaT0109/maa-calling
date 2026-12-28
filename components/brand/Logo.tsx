import Link from "next/link";
import { DialMark } from "./DialMark";

export function Logo({
  onDark = false,
  href = "/",
}: {
  onDark?: boolean;
  href?: string;
}) {
  return (
    <Link
      href={href}
      className={`group inline-flex min-h-10 shrink-0 items-center gap-2.5 whitespace-nowrap ${onDark ? "text-paper" : "text-ink"}`}
      aria-label="Maa Calling, home"
    >
      <DialMark
        size={30}
        className={`transition-transform duration-700 ease-out group-hover:rotate-[150deg] ${onDark ? "text-marigold" : "text-kumkum"}`}
        holeColor={onDark ? "var(--color-leaf)" : "var(--color-paper)"}
      />
      <span className="font-display text-[1.15rem] font-semibold leading-none tracking-tight sm:text-[1.35rem]">
        Maa Calling
      </span>
    </Link>
  );
}
