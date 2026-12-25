"use client";

/**
 * Who this browser is, as the page's corners need to know it: a visitor, or
 * someone signed in. Asked once per page and shared, so the header and the
 * home page do not each ask.
 */
import { useEffect, useState } from "react";

export interface Me {
  kind: "visitor" | "account" | "member";
  name?: string;
  /** False where families of one's own are not switched on yet. */
  families: boolean;
  canSignOut?: boolean;
}

let asked: Promise<Me | null> | null = null;

function ask(): Promise<Me | null> {
  asked ??= fetch("/api/me", { cache: "no-store" })
    .then((response) => (response.ok ? (response.json() as Promise<Me>) : null))
    .catch(() => null);
  return asked;
}

export function useMe(): Me | null {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    let alive = true;
    void ask().then((answer) => {
      if (alive) setMe(answer);
    });
    return () => {
      alive = false;
    };
  }, []);
  return me;
}
