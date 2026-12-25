"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { tabFor, tabPath, type TabId } from "@/lib/nav/tabs";

/** Where the marker last stood in this browser tab, so it can slide from there. */
const LAST_TAB_KEY = "mc-tab";

/**
 * The family side's tabs on a phone: a bar at the foot of the screen, with a
 * marigold marker that slides to the tab you are on. From tablet width up
 * the same tabs sit in the header instead, and this is not shown.
 */
export function TabBar({
  lang,
  tabs,
  label,
}: {
  lang: string;
  /** In order. A real family has no Radio tab yet. */
  tabs: { id: TabId; label: string; icon: ReactNode }[];
  /** What the bar is, for screen readers. */
  label: string;
}) {
  const pathname = usePathname();
  const active = tabFor(pathname);
  const index = tabs.findIndex((tab) => tab.id === active);
  const marker = useRef<HTMLSpanElement>(null);

  // While the bar is up, the page leaves room for it (see globals.css).
  useEffect(() => {
    if (index < 0) return;
    document.documentElement.dataset.tabs = "1";
    return () => {
      delete document.documentElement.dataset.tabs;
    };
  }, [index]);

  // Each page draws its own bar, so the marker starts where the last one stood and slides over.
  useEffect(() => {
    const dot = marker.current;
    if (!dot || index < 0) return;
    const kept = sessionStorage.getItem(LAST_TAB_KEY);
    sessionStorage.setItem(LAST_TAB_KEY, String(index));
    const from = kept === null ? index : Number(kept);
    if (!Number.isInteger(from) || from === index || from < 0 || from >= tabs.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    dot.style.transition = "none";
    dot.style.transform = `translateX(${from * 100}%)`;
    // Read once so the starting place is drawn before the move begins.
    void dot.offsetWidth;
    dot.style.transition = "";
    dot.style.transform = `translateX(${index * 100}%)`;
  }, [index, tabs.length]);

  if (index < 0) return null;

  return (
    <nav
      aria-label={label}
      className="tabbar fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 backdrop-blur-md sm:hidden"
    >
      <div className="relative mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        <span
          ref={marker}
          aria-hidden="true"
          className="tabbar-marker pointer-events-none absolute left-0 top-1.5 flex justify-center"
          style={{ width: `${100 / tabs.length}%`, transform: `translateX(${index * 100}%)` }}
        >
          <span className="h-8 w-14 rounded-full bg-marigold-tint" />
        </span>
        {tabs.map((tab) => {
          const here = tab.id === active;
          return (
            <Link
              key={tab.id}
              href={tabPath(tab.id, lang)}
              aria-current={here ? "page" : undefined}
              className={`relative flex min-h-[3.75rem] flex-col items-center justify-center gap-0.5 px-1 pb-1.5 pt-1.5 text-[0.72rem] leading-4 transition-colors duration-200 ${
                here ? "font-semibold text-ink" : "font-medium text-ink-faint"
              }`}
            >
              <span className={`flex h-8 items-center ${here ? "text-marigold-deep" : ""}`}>{tab.icon}</span>
              <span className="max-w-full truncate">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
