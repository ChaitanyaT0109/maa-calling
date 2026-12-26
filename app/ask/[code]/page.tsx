import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AskToJoin } from "@/components/ask/AskToJoin";
import { Logo } from "@/components/brand/Logo";
import { DialLoader } from "@/components/motion/DialLoader";
import { whoIs } from "@/lib/auth/session";
import { hashToken, isToken } from "@/lib/auth/tokens";
import { isUiLang } from "@/lib/i18n";
import { getPeople } from "@/lib/people";
import { inviteProblem } from "@/lib/people/shared";

export const metadata: Metadata = { title: "Ask to join", robots: { index: false, follow: false }, referrer: "no-referrer" };

/**
 * Where a family's group link leads. Opening it lets nobody in: it is a page
 * for asking, and the one who set the family up answers each request.
 */
export default function AskPage({ params }: PageProps<"/ask/[code]">) {
  return (
    <main className="muggu flex min-h-dvh flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-3xl items-center px-5 py-5 sm:px-8">
        <Logo />
      </header>
      <div className="mx-auto w-full max-w-md flex-1 px-5 pb-16 pt-6 sm:pt-12">
        <Suspense fallback={<DialLoader label="" className="flex-1" />}>
          <Ask params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function Ask({ params }: Pick<PageProps<"/ask/[code]">, "params">) {
  const { code } = await params;
  if (!isToken(code)) redirect("/link/unknown");
  const people = getPeople();
  const invite = await people.invite(hashToken(code));
  const problem = inviteProblem(invite, new Date());
  if (!invite || invite.kind !== "group" || problem) redirect(`/link/${problem ?? "unknown"}`);

  const who = await whoIs();
  // Someone already in this family has nothing to ask: take them to it.
  if (who.kind === "member" && who.family.id === invite.familyId) {
    redirect(who.member.role === "elder" ? `/${who.member.lang}/call/${who.member.id}` : `/${isUiLang(who.member.lang) ? who.member.lang : "en"}/family`);
  }
  const organiser = (await people.members(invite.familyId)).find((member) => member.organiser);
  return <AskToJoin code={code} organiser={organiser?.name ?? "The family"} already={who.kind === "member"} />;
}
