/**
 * Google sends the browser back here. If everything matches, this browser is
 * signed in: to its family if it has one, or ready to set one up.
 */
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { finishSignIn, googleConfig, redirectUriFor, type Pending } from "@/lib/auth/google";
import { deviceLabel, startSession } from "@/lib/auth/session";
import { hashGoogleSub } from "@/lib/auth/tokens";
import { getPeople } from "@/lib/people";
import { PENDING_COOKIE } from "../route";

export async function GET(request: Request) {
  const asked = new URL(request.url);
  const back = (why: string) => {
    const response = NextResponse.redirect(new URL(`/start?signin=${why}`, asked));
    response.cookies.delete({ name: PENDING_COOKIE, path: "/auth/google" });
    return response;
  };

  const config = googleConfig();
  if (!config) return back("unavailable");

  const jar = await cookies();
  let pending: Pending | undefined;
  try {
    pending = JSON.parse(jar.get(PENDING_COOKIE)?.value ?? "") as Pending;
  } catch {
    pending = undefined;
  }
  const code = asked.searchParams.get("code");
  // The state must be the one this browser was sent away with.
  if (!pending || !code || asked.searchParams.get("state") !== pending.state) return back("failed");

  try {
    const identity = await finishSignIn(config, redirectUriFor(request), code, pending);
    const people = getPeople();
    const googleSub = hashGoogleSub(identity.sub);
    const account =
      (await people.accountByGoogle(googleSub)) ?? (await people.createAccount({ googleSub, name: identity.name }));
    const seat = await people.memberOfAccount(account.id);
    await startSession({
      familyId: seat?.familyId ?? null,
      memberId: seat?.id ?? null,
      accountId: account.id,
      device: deviceLabel(request.headers.get("user-agent")),
    });
    jar.delete({ name: PENDING_COOKIE, path: "/auth/google" });
    // Someone who already has a family goes to it; anyone else carries on setting one up.
    return NextResponse.redirect(new URL(seat && pending.next === "/start" ? "/en/family" : pending.next, asked));
  } catch (error) {
    console.error("Sign-in failed:", error);
    return back("failed");
  }
}
