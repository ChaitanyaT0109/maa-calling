"use client";

import Link from "next/link";
import { useMe } from "@/lib/me";

/**
 * The corner of the header that knows who you are. A visitor is offered
 * "Sign in", on every screen size; someone signed in sees their name. It
 * stays empty where families of one's own are not switched on yet, so it
 * never leads to a closed door.
 */
export function AccountLink({ signIn = "Sign in" }: { signIn?: string }) {
  const me = useMe();
  if (!me || !me.families) return null;

  if (me.kind === "visitor") {
    return (
      <Link
        href="/start"
        className="inline-flex h-10 items-center whitespace-nowrap rounded-full bg-ink px-4 text-sm font-semibold text-paper transition-colors hover:bg-[#3a2f27]"
      >
        {signIn}
      </Link>
    );
  }

  return (
    <form action="/auth/signout" method="post" className="flex items-center gap-2">
      <Link
        href="/start"
        className="inline-flex h-10 max-w-28 items-center truncate whitespace-nowrap text-sm font-semibold text-ink-soft hover:text-ink sm:max-w-none"
      >
        {me.name}
      </Link>
      {me.canSignOut ? (
        <button
          type="submit"
          className="hidden whitespace-nowrap rounded-full border-[1.5px] border-ink/20 px-3 py-1.5 text-sm font-semibold text-ink-soft transition-colors hover:border-ink/45 hover:text-ink sm:inline-flex"
        >
          Sign out
        </button>
      ) : null}
    </form>
  );
}
