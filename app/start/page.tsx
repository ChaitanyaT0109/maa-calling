import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Logo } from "@/components/brand/Logo";
import { DialLoader } from "@/components/motion/DialLoader";
import { StartFlow, type StartState } from "@/components/start/StartFlow";
import { googleConfig } from "@/lib/auth/google";
import { whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { getPeople } from "@/lib/people";
import { familiesReady } from "@/lib/people/ready";

export const metadata: Metadata = { title: "Set up your family" };

/**
 * Setting a family up: sign in, say who the operator should listen to, and
 * send her the one link she needs. Three short steps, in English for now.
 */
export default function StartPage({ searchParams }: PageProps<"/start">) {
  return (
    <main className="muggu flex min-h-dvh flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
      </header>
      <Suspense fallback={<DialLoader label="" className="flex-1" />}>
        <Start searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Start({ searchParams }: Pick<PageProps<"/start">, "searchParams">) {
  await connection();
  const [who, ready, query] = await Promise.all([whoIs(), familiesReady(), searchParams]);
  const signin = typeof query.signin === "string" ? query.signin : undefined;

  let state: StartState;
  if (!ready) {
    state = { step: "closed" };
  } else if (who.kind === "visitor") {
    state = { step: "signin", google: Boolean(googleConfig()), problem: signin };
  } else if (who.kind === "account") {
    state = { step: "form", yourName: who.account.name === "Friend" ? "" : who.account.name };
  } else {
    // Her phone has no business here, and neither has anyone who cannot manage the family.
    if (who.member.role === "elder") redirect(`/${who.member.lang}/call/${who.member.id}`);
    if (!may(who, "manage")) redirect("/en/family");
    const people = getPeople();
    const members = await people.members(who.family.id);
    // Someone who started without Google has no way back in after signing out, so is not offered it.
    const account = who.member.accountId ? await people.account(who.member.accountId) : null;
    state = {
      step: "manage",
      canSignBackIn: Boolean(account?.googleSub),
      reads: who.member.lang === "en" || who.member.lang === "hi" || who.member.lang === "te" || who.member.lang === "ta" || who.member.lang === "kn" ? who.member.lang : "en",
      elders: members
        .filter((member) => member.role === "elder")
        .map((member) => ({ id: member.id, name: member.name, nameNative: member.nameNative ?? null, lang: member.lang })),
    };
  }
  return <StartFlow initial={state} />;
}
