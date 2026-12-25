"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface Me {
  kind: "visitor" | "account" | "member";
  name?: string;
  families: boolean;
  canSignOut?: boolean;
}

/**
 * The corner of the header that knows who you are. It asks after the page
 * has loaded, so every page can stay the same for everyone and be served
 * from the cache. It shows nothing until there is something true to show.
 */
export function AccountLink() {
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/me", { cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<Me>) : null))
      .then((answer) => {
        if (alive && answer) setMe(answer);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  if (!me || !me.families) return null;

  if (me.kind === "visitor") {
    return (
      <Link
        href="/start"
        className="hidden whitespace-nowrap rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper transition-colors hover:bg-[#3a2f27] sm:inline-flex"
      >
        Set up your family
      </Link>
    );
  }

  return (
    <form action="/auth/signout" method="post" className="hidden items-center gap-2 sm:flex">
      <Link href="/start" className="whitespace-nowrap text-sm font-semibold text-ink-soft hover:text-ink">
        {me.name}
      </Link>
      {me.canSignOut ? (
        <button
          type="submit"
          className="whitespace-nowrap rounded-full border-[1.5px] border-ink/20 px-3 py-1.5 text-sm font-semibold text-ink-soft transition-colors hover:border-ink/45 hover:text-ink"
        >
          Sign out
        </button>
      ) : null}
    </form>
  );
}
