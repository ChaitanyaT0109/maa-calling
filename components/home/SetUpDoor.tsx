"use client";

import { ButtonLink } from "@/components/ui/Button";
import { useMe } from "@/lib/me";

/**
 * The second door on the home page: set up your own family. It leads to
 * sign-in. It appears only for a visitor, and only where families of one's
 * own are switched on, so it never opens onto a closed page.
 */
export function SetUpDoor() {
  const me = useMe();
  if (!me?.families || me.kind !== "visitor") return null;
  return (
    <ButtonLink href="/start" variant="solid" size="xl" className="animate-rise whitespace-nowrap">
      Set up your family
    </ButtonLink>
  );
}
