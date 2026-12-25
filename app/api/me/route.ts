/**
 * What the header needs to know about this browser: whether it is signed in,
 * to which family, and whether families can be set up here at all.
 */
import { googleConfig } from "@/lib/auth/google";
import { whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { getPeople } from "@/lib/people";
import { familiesReady } from "@/lib/people/ready";

export async function GET() {
  const who = await whoIs();
  const base = { google: Boolean(googleConfig()), families: await familiesReady() };
  if (who.kind === "member") {
    const account = who.member.accountId ? await getPeople().account(who.member.accountId) : null;
    return Response.json({
      ...base,
      kind: "member",
      // Only someone who can sign back in is offered a way to sign out.
      canSignOut: Boolean(account?.googleSub),
      name: who.member.name,
      family: who.family.name,
      role: who.member.role,
      organiser: may(who, "manage"),
    });
  }
  if (who.kind === "account") return Response.json({ ...base, kind: "account", name: who.account.name });
  return Response.json({ ...base, kind: "visitor" });
}
