/**
 * The session a browser carries, as the app's pages and routes use it.
 *
 * The cookie holds a random token the page's own scripts cannot read; the
 * server keeps only its hash (lib/auth/tokens.ts). Everything about what a
 * visitor may do is decided in lib/auth/who.ts.
 */
import { cookies } from "next/headers";
import { getPeople } from "../people";
import { SESSION_DAYS } from "../people/shared";
import { currentLine, openLine } from "../store/session";
import { hashToken, newToken } from "./tokens";
import { resolveWho, VISITOR, type Who } from "./who";

export const SESSION_COOKIE = "mc-session";

export const sessionCookie = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_DAYS * 24 * 60 * 60,
} as const;

/**
 * Who is asking. If the people store cannot be reached they are a visitor,
 * never an error page.
 */
export async function whoIs(): Promise<Who> {
  // Reading the cookie stays outside the guard: while a page is being built
  // ahead of time the framework answers this in its own way, and must be let through.
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return VISITOR;
  try {
    return await resolveWho(getPeople(), token);
  } catch (error) {
    console.error("Could not tell who is asking:", error);
    return VISITOR;
  }
}

/** The line to read from: a family's own, or the visitor's sample line if they have one. */
export async function lineFor(who: Who): Promise<string | null> {
  if (who.kind === "member") return who.family.id;
  if (who.kind === "visitor") return currentLine();
  return null;
}

/** The line to write to. It may set a cookie, so only route handlers can call it. */
export async function openLineFor(who: Who): Promise<string> {
  if (who.kind === "member") return who.family.id;
  if (who.kind === "visitor") return openLine();
  throw new Error("Set a family up before leaving anything on its line.");
}

/** Signs this browser in. Route handlers only. Returns nothing: the token never leaves the cookie. */
export async function startSession(seat: {
  familyId: string | null;
  memberId: string | null;
  accountId: string | null;
  device?: string | null;
}): Promise<string> {
  const token = newToken();
  const tokenHash = hashToken(token);
  await getPeople().createSession({ tokenHash, ...seat });
  (await cookies()).set(SESSION_COOKIE, token, sessionCookie);
  return tokenHash;
}

/** Signs this browser out and forgets its session. Route handlers only. */
export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await getPeople().endSession(hashToken(token));
  jar.delete(SESSION_COOKIE);
}

/**
 * Whether a request that changes something came from this site's own pages.
 * Browsers say where a POST came from; another site's page cannot fake it.
 */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (origin === null) {
    const site = request.headers.get("sec-fetch-site");
    return site === null || site === "same-origin" || site === "none";
  }
  try {
    const asked = new URL(request.url);
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? asked.host;
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** A few words about the device, for the organiser's list of who is signed in. */
export function deviceLabel(userAgent: string | null): string {
  const ua = userAgent ?? "";
  const kind = /iPhone/.test(ua)
    ? "iPhone"
    : /iPad/.test(ua)
      ? "iPad"
      : /Android/.test(ua)
        ? /Mobile/.test(ua)
          ? "Android phone"
          : "Android tablet"
        : /Windows/.test(ua)
          ? "Windows computer"
          : /Macintosh|Mac OS/.test(ua)
            ? "Mac"
            : /Linux/.test(ua)
              ? "Linux computer"
              : "A device";
  return kind;
}
