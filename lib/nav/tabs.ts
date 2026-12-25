/**
 * The family side's four tabs. On a phone they sit in a bar at the foot of
 * the screen; from tablet width up they move into the header. Which tab a
 * page belongs to is decided here, so both draw the same answer.
 */
export const TAB_IDS = ["today", "people", "calls", "radio"] as const;
export type TabId = (typeof TAB_IDS)[number];

export function tabPath(tab: TabId, lang: string): string {
  switch (tab) {
    case "today":
      return `/${lang}/family`;
    case "people":
      return `/${lang}/family/people`;
    case "calls":
      return `/${lang}/family/calls`;
    case "radio":
      return `/${lang}/radio`;
  }
}

/** The tab a page belongs to, or null for a page outside the family side (the home page, her dial). */
export function tabFor(pathname: string): TabId | null {
  const [, , section, page] = pathname.replace(/\/+$/, "").split("/");
  if (section === "radio" && page === undefined) return "radio";
  if (section !== "family") return null;
  if (page === undefined) return "today";
  if (page === "people") return "people";
  if (page === "calls") return "calls";
  return null;
}
