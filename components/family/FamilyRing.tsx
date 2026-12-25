import { nameIn } from "@/lib/domain/display";
import type { Bond, Member } from "@/lib/domain/types";
import { getStrings, type Strings, type UiLang } from "@/lib/i18n";
import { Avatar } from "./Avatar";

function warmth(
  daysSince: number,
  labels: Strings["family"]["warmth"],
): { label: string; bar: string; text: string; fill: number } {
  // No call behind this bond yet: due one, with an empty bar.
  if (daysSince < 0) {
    return { label: labels.due, bar: "bg-marigold", text: "text-marigold-deep", fill: 0.06 };
  }
  if (daysSince <= 3) {
    return { label: labels.close, bar: "bg-leaf-soft", text: "text-leaf", fill: 1 };
  }
  if (daysSince <= 10) {
    return {
      label: labels.due,
      bar: "bg-marigold",
      text: "text-marigold-deep",
      fill: 0.6,
    };
  }
  return {
    label: labels.long,
    bar: "bg-kumkum",
    text: "text-kumkum-deep",
    fill: 0.25,
  };
}

/**
 * The family ring: how each relationship is doing, measured only in real
 * calls between two people. Time with the AI is never counted here.
 */
export function FamilyRing({
  bonds,
  members,
  lang,
}: {
  bonds: Bond[];
  members: Member[];
  lang: UiLang;
}) {
  const t = getStrings(lang);
  return (
    <ul className="grid gap-4">
      {bonds.map((bond, index) => {
        const member = members.find((m) => m.id === bond.memberId);
        if (!member) return null;
        const state = warmth(bond.daysSince, t.family.warmth);
        const name = nameIn(member, lang);
        return (
          <li
            key={bond.memberId}
            className="animate-rise"
            style={{ animationDelay: `${120 + index * 90}ms` }}
          >
            <div className="flex items-center gap-3.5">
              <Avatar member={member} size="md" label={name} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-semibold">{name}</p>
                  <p className={`text-xs font-semibold ${state.text}`}>
                    {state.label}
                  </p>
                </div>
                <p className="text-sm text-ink-faint">
                  {bond.daysSince < 0 ? t.family.neverSpoke : t.family.spoke(bond.daysSince)}
                </p>
              </div>
            </div>
            <div
              className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-ink/8"
              role="img"
              aria-label={`${name}: ${state.label}`}
            >
              <div
                className={`h-full rounded-full ${state.bar} transition-[width,background-color] duration-1000 ease-out`}
                style={{ width: `${state.fill * 100}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
