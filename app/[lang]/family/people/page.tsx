import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AddSomeone } from "@/components/family/AddSomeone";
import { Avatar } from "@/components/family/Avatar";
import { DeleteFamily } from "@/components/family/DeleteFamily";
import { JoinRequests } from "@/components/family/JoinRequests";
import { PhoneEdit } from "@/components/family/PhoneEdit";
import { PersonLink } from "@/components/family/PersonLink";
import { DialLoader } from "@/components/motion/DialLoader";
import { SidesSwitch } from "@/components/site/SidesSwitch";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { ClockIcon, DeviceIcon, LetterIcon } from "@/components/ui/Icons";
import { whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { nameIn, ownLang, ownScriptName } from "@/lib/domain/display";
import type { Member } from "@/lib/domain/types";
import { dayLabel, receivedLabel } from "@/lib/domain/when";
import { familyFor } from "@/lib/family/resolve";
import { seatOf, type Seat } from "@/lib/family/seats";
import {
  SPEECH_LANGS,
  UI_LANGS,
  getStrings,
  isUiLang,
  languageInfo,
  speechInfo,
  speechLangFor,
  type Strings,
} from "@/lib/i18n";
import { getPeople } from "@/lib/people";
import { familiesReady } from "@/lib/people/ready";

export const metadata: Metadata = { title: "Family" };

export default function PeoplePage({ params }: PageProps<"/[lang]/family/people">) {
  return (
    <Suspense fallback={<DialLoader className="flex-1" />}>
      <People params={params} />
    </Suspense>
  );
}

/** Where someone stands, in a few words and a colour. */
function standing(seat: Seat | undefined, t: Strings, when: (at: string) => string) {
  switch (seat?.state) {
    case "joined":
      return { text: t.people.joined(when(seat.since)), tone: "text-leaf", icon: <DeviceIcon size={18} /> };
    case "sent":
      return { text: t.people.sent, tone: "text-marigold-deep", icon: <LetterIcon size={18} /> };
    case "lapsed":
      return { text: t.people.lapsed, tone: "text-kumkum-deep", icon: <ClockIcon size={18} /> };
    case "none":
      return { text: t.people.none, tone: "text-ink-faint", icon: <LetterIcon size={18} /> };
    default:
      return { text: t.people.sample, tone: "text-ink-faint", icon: null };
  }
}

async function People({ params }: Pick<PageProps<"/[lang]/family/people">, "params">) {
  const { lang } = await params;
  if (!isUiLang(lang)) notFound();
  const t = getStrings(lang);

  // Who is in a family is read when they ask, never baked in.
  await connection();
  const now = new Date();
  const who = await whoIs();
  if (who.kind === "member" && !may(who, "read-family")) {
    redirect(`/${who.member.lang}/call/${who.member.id}`);
  }
  if (who.kind === "account") redirect("/start");
  const view = await familyFor(who);
  const everyone: Member[] = [view.you, ...view.members];

  // In a real family: where each person stands, and who set it up.
  const seats = new Map<string, Seat>();
  let organiserId: string | undefined;
  let asking: { id: string; name: string; asked: string }[] = [];
  const manage = who.kind === "member" && may(who, "manage");
  if (who.kind === "member") {
    const people = getPeople();
    const [records, invites, sessions, requests] = await Promise.all([
      people.members(who.family.id),
      people.invites(who.family.id),
      people.sessions(who.family.id),
      // Only the one who answers them needs to know who is waiting.
      manage ? people.joinRequests(who.family.id) : Promise.resolve([]),
    ]);
    asking = requests.map((request) => ({
      id: request.id,
      name: request.name,
      asked: receivedLabel(new Date(request.createdAt), now).en,
    }));
    organiserId = records.find((record) => record.organiser)?.id;
    for (const member of everyone) seats.set(member.id, seatOf(member.id, invites, sessions, now));
  }
  const canSetUp = view.sample && (await familiesReady());

  const linkLabels = {
    whatsapp: t.people.whatsapp,
    copy: t.people.copy,
    copied: t.people.copied,
    note: t.people.linkNote,
    newLink: t.people.newLink,
    failed: t.people.failed,
  };

  return (
    <>
      <SiteHeader lang={lang} elder={view.elders[0]} sample={view.sample} tabs />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-20 pt-8 sm:px-8 sm:pt-12">
        {view.sample && view.elders[0] ? (
          <div className="mb-8">
            <SidesSwitch lang={lang} you={view.you} elder={view.elders[0]} side="family" setUp={canSetUp} />
          </div>
        ) : null}
        <header className="animate-rise">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-marigold-deep">{t.people.eyebrow}</p>
          <h1 className="mt-3 font-display text-4xl font-semibold !leading-tight tracking-tight sm:text-5xl">
            {t.people.title}
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-ink-soft">{view.sample ? t.people.sampleNote : t.people.intro}</p>
        </header>

        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {everyone.map((member, index) => {
            const you = member.id === view.you.id;
            const name = nameIn(member, lang);
            // Shown only when it says something the first name does not.
            const written = ownScriptName(member, lang);
            const ownName = written && written !== name ? written : undefined;
            const language = speechInfo(speechLangFor(member.lang));
            const kin = member.kin && member.kin in t.kin ? t.kin[member.kin as keyof Strings["kin"]] : undefined;
            const about = [
              member.role === "elder" ? t.people.speaks(language.name) : t.people.reads(language.name),
              member.place[lang],
            ].filter(Boolean);
            const stand = standing(seats.get(member.id), t, (at) => dayLabel(new Date(at), lang));
            const seat = seats.get(member.id);
            return (
              <li
                key={member.id}
                className="animate-rise flex flex-col rounded-card border border-line bg-card p-5 shadow-card sm:p-6"
                style={{ animationDelay: `${80 + index * 70}ms` }}
              >
                <div className="flex items-center gap-3.5">
                  <Avatar member={member} size="md" label={name} />
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {name}
                      {ownName ? (
                        <span lang={ownLang(member)} className="font-normal text-ink-faint">
                          {" "}
                          {ownName}
                        </span>
                      ) : null}
                      {kin ? <span className="font-normal text-ink-faint"> · {kin}</span> : null}
                    </p>
                    <p className="text-sm text-ink-faint">{about.join(" · ")}</p>
                  </div>
                </div>

                <p className={`mt-4 flex items-center gap-2 text-[0.95rem] font-semibold ${you ? "text-ink-soft" : stand.tone}`}>
                  {you ? null : stand.icon}
                  {you ? t.people.you : stand.text}
                </p>
                {member.id === organiserId && !you ? (
                  <p className="mt-1 text-sm text-ink-faint">{t.people.organiser}</p>
                ) : null}

                {/* Her number is what the Call button rings. The organiser keeps it. */}
                {manage && member.role === "elder" ? (
                  <PhoneEdit memberId={member.id} name={name} phone={member.phone} />
                ) : null}

                {/* Only the one who set the family up can make links, and never one for themself. */}
                {manage && !you && seat && seat.state !== "joined" ? (
                  <div className="mt-4">
                    <PersonLink memberId={member.id} labels={linkLabels} />
                  </div>
                ) : null}
              </li>
            );
          })}
          {manage ? (
            <li className="sm:col-span-2 lg:col-span-1 lg:[&:has(section)]:col-span-2">
              <AddSomeone
                label={t.people.add}
                speechLangs={SPEECH_LANGS.map((code) => {
                  const info = speechInfo(code);
                  return { code, name: code === "en" ? info.name : `${info.name} (${info.nativeName})` };
                })}
                readingLangs={UI_LANGS.map((code) => {
                  const info = languageInfo(code);
                  return { code, name: code === "en" ? info.name : `${info.name} (${info.nativeName})` };
                })}
                labels={linkLabels}
              />
            </li>
          ) : null}
        </ul>

        {manage ? (
          <JoinRequests
            waiting={asking}
            lang={lang}
            labels={{ whatsapp: t.people.whatsapp, copy: t.people.copy, copied: t.people.copied, note: "It works for 7 days, or until you make another." }}
          />
        ) : null}

        {/* Last on the page, and only for the one who set the family up. */}
        {manage ? <DeleteFamily labels={{ ...t.people.remove, close: t.common.close }} /> : null}
      </main>
      <SiteFooter />
    </>
  );
}
