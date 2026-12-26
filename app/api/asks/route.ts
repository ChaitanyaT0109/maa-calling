/**
 * Asking to join a family from its group link.
 *
 *   POST  a name and a reading language. The device that asks is given a
 *         token of its own; nothing opens for it yet. If the organiser says
 *         yes, a session is made under that same token, so the device is in
 *         with no second link.
 *   GET   where this device's request stands, for the page that waits.
 */
import { cookies } from "next/headers";
import { sameOrigin, SESSION_COOKIE, sessionCookie, whoIs } from "@/lib/auth/session";
import { hashToken, isToken, newToken } from "@/lib/auth/tokens";
import { isUiLang } from "@/lib/i18n";
import { getPeople } from "@/lib/people";
import { inviteProblem, MOST_WAITING } from "@/lib/people/shared";

const clean = (value: unknown) =>
  String(value ?? "")
    .replace(/[\u0000-\u001f<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "not_allowed" }, { status: 403 });
  let body: { code?: unknown; name?: unknown; lang?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const code = String(body.code ?? "");
  const name = clean(body.name);
  const lang = typeof body.lang === "string" && isUiLang(body.lang) ? body.lang : "en";
  if (!isToken(code)) return Response.json({ error: "unknown_link" }, { status: 404 });
  if (name.length < 1) return Response.json({ error: "bad_input", field: "name" }, { status: 400 });

  const people = getPeople();
  const invite = await people.invite(hashToken(code));
  if (!invite || invite.kind !== "group" || inviteProblem(invite, new Date())) {
    return Response.json({ error: "unknown_link" }, { status: 404 });
  }

  const who = await whoIs();
  // Someone already in a family stays in it: asking must never sign them out of their own.
  if (who.kind === "member") return Response.json({ error: "already_in_a_family" }, { status: 409 });
  if ((await people.joinRequests(invite.familyId)).length >= MOST_WAITING) {
    return Response.json({ error: "too_many_waiting" }, { status: 429 });
  }

  const jar = await cookies();
  // Someone signed in with no family yet keeps their session; anyone else gets a token to wait with.
  const held = who.kind === "account" ? jar.get(SESSION_COOKIE)?.value : undefined;
  const token = held ?? newToken();
  await people.createJoinRequest({ familyId: invite.familyId, name, lang, tokenHash: hashToken(token) });
  if (!held) jar.set(SESSION_COOKIE, token, sessionCookie);
  return Response.json({ state: "waiting" });
}

export async function GET() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return Response.json({ state: "none" });
  const asked = await getPeople().joinRequestByToken(hashToken(token));
  if (!asked) return Response.json({ state: "none" });
  const state = asked.decidedAt === null ? "waiting" : asked.accepted ? "in" : "declined";
  // Where the language was not kept, the page that waits goes by the one chosen on it.
  return Response.json({ state, lang: asked.lang ?? null }, { headers: { "cache-control": "no-store" } });
}
