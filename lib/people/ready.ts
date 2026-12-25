/**
 * Whether families can be set up here: the hosted database needs its tables
 * (supabase/schema.sql) before they can. Asked once, then remembered for a
 * while, so pages can hide the door until there is a room behind it.
 */
import { getPeople } from "./index";

let known: { at: number; ok: boolean } | undefined;

export async function familiesReady(): Promise<boolean> {
  if (known && Date.now() - known.at < 5 * 60 * 1000) return known.ok;
  let ok = true;
  try {
    await getPeople().family("f-000000000000000000000000");
  } catch {
    ok = false;
  }
  known = { at: Date.now(), ok };
  return ok;
}
