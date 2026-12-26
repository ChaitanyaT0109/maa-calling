/**
 * Opens an invite link.
 *
 * A personal link seats one device as one person, once. It is swapped for a
 * session at once and the browser is sent on to a clean address, so the
 * secret does not sit in the address bar or travel on as a referrer.
 *
 * She will tap the same WhatsApp message every day, so a link that has been
 * used still opens her dial on the phone that used it.
 *
 * Any other code is a sample line (see lib/store/line.ts): two devices that
 * open it share one copy of the made-up family. It can never name a real one.
 */
import { NextResponse } from "next/server";
import { deviceLabel, startSession, whoIs } from "@/lib/auth/session";
import { hashToken, isToken } from "@/lib/auth/tokens";
import { isUiLang } from "@/lib/i18n";
import { getPeople } from "@/lib/people";
import { inviteProblem, type MemberRecord } from "@/lib/people/shared";
import { isVisitorLine, LINE_COOKIE } from "@/lib/store/line";
import { lineCookie } from "@/lib/store/session";

function homeOf(member: MemberRecord): string {
  if (member.role === "elder") return `/${member.lang}/call/${member.id}`;
  // Family read the pages in their own language where the pages are written in it.
  return `/${isUiLang(member.lang) ? member.lang : "en"}/family`;
}

function sendTo(path: string, request: Request) {
  const response = NextResponse.redirect(new URL(path, request.url), 303);
  response.headers.set("referrer-policy", "no-referrer");
  response.headers.set("cache-control", "no-store");
  return response;
}

export async function GET(request: Request, context: RouteContext<"/join/[code]">) {
  const { code } = await context.params;
  const line = code.toLowerCase();

  if (isToken(code)) {
    try {
      return await openInvite(code, request);
    } catch (error) {
      // The people store could not be reached: say the link cannot be used, never an error page.
      console.error("Could not open an invite link:", error);
      return sendTo("/link/unknown", request);
    }
  }

  if (!isVisitorLine(line)) return sendTo("/link/unknown", request);
  const response = sendTo("/", request);
  response.cookies.set(LINE_COOKIE, line, lineCookie);
  return response;
}

async function openInvite(code: string, request: Request) {
  const people = getPeople();
  const tokenHash = hashToken(code);
  const invite = await people.invite(tokenHash);
  const problem = inviteProblem(invite, new Date());

  // A group link opens nothing by itself: it leads to the page where one can ask to join.
  if (invite && invite.kind === "group" && !problem) return sendTo(`/ask/${code}`, request);
  if (invite && invite.memberId && problem === "used") {
    // The phone that used this link may open it again as often as it likes.
    const who = await whoIs();
    if (who.kind === "member" && who.member.id === invite.memberId) return sendTo(homeOf(who.member), request);
  }
  if (!invite || problem || invite.kind !== "personal" || !invite.memberId) {
    return sendTo(`/link/${problem ?? "unknown"}`, request);
  }

  const taken = await people.useInvite(tokenHash);
  const member = taken?.memberId ? await people.member(taken.memberId) : null;
  if (!taken || !member) return sendTo("/link/used", request);

  await startSession({
    familyId: member.familyId,
    memberId: member.id,
    accountId: member.accountId,
    device: deviceLabel(request.headers.get("user-agent")),
  });
  return sendTo(homeOf(member), request);
}
