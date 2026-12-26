"use client";

import { ButtonLink } from "@/components/ui/Button";
import { useMe } from "@/lib/me";

/**
 * The second door on the home page. For most people it sets up a family of
 * their own. Someone already in a family gets the way back in, and where
 * families of one's own are switched off it opens the sample family's page,
 * so the door never opens onto a closed one.
 */
export function SetUpDoor() {
  const me = useMe();
  const door =
    me?.kind === "member"
      ? { href: "/en/family", label: "Open your family" }
      : me && !me.families
        ? { href: "/en/family", label: "Open the family page" }
        : { href: "/start", label: "Set up your family" };
  return (
    <ButtonLink href={door.href} variant="outline" size="xl" className="whitespace-nowrap">
      {door.label}
    </ButtonLink>
  );
}
