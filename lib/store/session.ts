/**
 * Which line the browser making this request is on. The line is kept in a
 * cookie the page's own scripts cannot read.
 */
import { cookies } from "next/headers";
import { isVisitorLine, LINE_COOKIE, LINE_SECONDS, newLine } from "./line";

export const lineCookie = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: LINE_SECONDS,
} as const;

/** The line this browser is on, or null if it has not left word or joined one yet. */
export async function currentLine(): Promise<string | null> {
  const value = (await cookies()).get(LINE_COOKIE)?.value;
  return isVisitorLine(value) ? value : null;
}

/**
 * The line this browser is on, opening a new private one if it has none.
 * It sets a cookie, so it can only be called from a route handler.
 */
export async function openLine(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(LINE_COOKIE)?.value;
  if (isVisitorLine(existing)) return existing;
  const line = newLine();
  jar.set(LINE_COOKIE, line, lineCookie);
  return line;
}
