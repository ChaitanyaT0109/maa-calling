import type { Bond, Member } from "@/lib/domain/types";
import { Avatar } from "./Avatar";

function warmth(daysSince: number): {
  label: string;
  bar: string;
  text: string;
  fill: number;
} {
  if (daysSince <= 3) {
    return { label: "Close", bar: "bg-leaf-soft", text: "text-leaf", fill: 1 };
  }
  if (daysSince <= 10) {
    return {
      label: "Due a call",
      bar: "bg-marigold",
      text: "text-marigold-deep",
      fill: 0.6,
    };
  }
  return {
    label: "It has been a while",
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
}: {
  bonds: Bond[];
  members: Member[];
}) {
  return (
    <ul className="grid gap-4">
      {bonds.map((bond, index) => {
        const member = members.find((m) => m.id === bond.memberId);
        if (!member) return null;
        const state = warmth(bond.daysSince);
        return (
          <li
            key={bond.memberId}
            className="animate-rise"
            style={{ animationDelay: `${120 + index * 90}ms` }}
          >
            <div className="flex items-center gap-3.5">
              <Avatar member={member} size="md" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-semibold">{member.name}</p>
                  <p className={`text-xs font-semibold ${state.text}`}>
                    {state.label}
                  </p>
                </div>
                <p className="text-sm text-ink-faint">
                  You spoke {bond.lastSpokeLabel}
                </p>
              </div>
            </div>
            <div
              className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-ink/8"
              role="img"
              aria-label={`${member.name}: ${state.label}, ${bond.callsThisMonth} calls this month`}
            >
              <div
                className={`h-full origin-left rounded-full ${state.bar} transition-transform duration-1000 ease-out`}
                style={{ width: `${state.fill * 100}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
