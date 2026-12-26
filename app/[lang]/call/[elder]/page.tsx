import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/brand/Logo";
import { FamilyReplies } from "@/components/elder/FamilyReplies";
import { OperatorDial } from "@/components/elder/OperatorDial";
import { OperatorTalk } from "@/components/elder/OperatorTalk";
import { ShowPaper } from "@/components/elder/ShowPaper";
import { DialLoader } from "@/components/motion/DialLoader";
import { TourGuide } from "@/components/tour/TourGuide";
import { LanguageMenu } from "@/components/site/LanguageMenu";
import { SidesSwitch } from "@/components/site/SidesSwitch";
import { ShieldIcon } from "@/components/ui/Icons";
import { nameIn } from "@/lib/domain/display";
import { whoIs } from "@/lib/auth/session";
import { familyFor } from "@/lib/family/resolve";
import { elders, family } from "@/lib/fixtures/family";
import { SPEECH_LANGS, isSpeechLang, isUiLang, speechLangFor } from "@/lib/i18n";
import { elderStrings } from "@/lib/i18n/elder";
import { OPERATOR_LANGS } from "@/lib/operator/config";

export const metadata: Metadata = { title: "Talk to the operator" };

export function generateStaticParams() {
  return SPEECH_LANGS.flatMap((lang) =>
    elders.map((elder) => ({ lang, elder: elder.id })),
  );
}

/**
 * The elder's screen. The app opens it in English, where the dial works out
 * which language is being spoken. The menu in the corner changes the screen
 * to any language the operator speaks, and the dial then listens in that one.
 */
export default function ElderCallPage({
  params,
}: PageProps<"/[lang]/call/[elder]">) {
  return (
    <main className="muggu flex min-h-dvh flex-1 flex-col">
      {/* The dial turns while the page finds out whose phone this is. */}
      <Suspense fallback={<DialLoader label="" className="flex-1" />}>
        <ElderCall params={params} />
      </Suspense>
    </main>
  );
}

async function ElderCall({
  params,
}: Pick<PageProps<"/[lang]/call/[elder]">, "params">) {
  const { lang, elder: elderId } = await params;
  if (!isSpeechLang(lang)) notFound();

  // The sample family's dials are open to all and need no look at who is
  // asking. Any other address is a real person's dial, and opens only on
  // her own phone.
  let elder = elders.find((member) => member.id === elderId);
  let you = family.you;
  const sample = elder !== undefined;
  if (!elder) {
    const who = await whoIs();
    if (who.kind !== "member") notFound();
    if (who.member.role !== "elder") redirect("/en/family");
    if (who.member.id !== elderId) notFound();
    const view = await familyFor(who);
    elder = view.byId(elderId);
    if (!elder) notFound();
    you = view.you;
  }
  // Her name in the page's script: written out for the five reading
  // languages, and in her own script when the page is in her language.
  const herName = isUiLang(lang)
    ? elder.name[lang]
    : speechLangFor(elder.lang) === lang
      ? elder.nativeName
      : undefined;

  const t = elderStrings(lang);
  // Names are written in the five reading languages. In the others the
  // greeting and the confirmation do without them.
  const reading = isUiLang(lang) ? lang : undefined;
  // Only plain strings can cross to the client component.
  const dialCopy = {
    press: t.press,
    pressHint: t.pressHint,
    dialling: t.dialling,
    listening: t.listening,
    listeningHint: t.listeningHint,
    hangUp: t.hangUp,
    sending: t.sending,
    sent: t.sent(reading ? nameIn(you, reading) : undefined),
    micBlocked: t.micBlocked,
    notHeard: t.notHeard,
    failed: t.failed,
  };

  return (
    <>
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-5 py-5 sm:px-8">
        <Logo />
        <LanguageMenu current={lang} label={t.language} speaking />
      </header>

      {/* The sample family is two phones in one browser; a real elder's phone is only her dial. */}
      {sample ? (
        <div className="mx-auto flex w-full max-w-3xl justify-center px-5 sm:px-8">
          <SidesSwitch lang={isUiLang(lang) ? lang : "en"} you={you} elder={elder} side="elder" />
        </div>
      ) : null}
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 py-6 sm:px-8">
        <p className="mb-8 animate-rise font-display text-2xl text-ink-soft sm:text-3xl">
          {t.greeting(herName)}
        </p>
        <FamilyReplies
          elderId={elder.id}
          copy={{ title: t.replyTitle, listen: t.replyListen, heard: t.replyHeard }}
        />
        <OperatorDial copy={dialCopy} lang={lang} elderId={elder.id} />
        {t.note ? (
          <p className="mt-2 max-w-md text-center text-base text-ink-faint">{t.note}</p>
        ) : null}
        {/* Show a paper: one press opens the camera. In the five languages its lines are written in. */}
        {t.paper && reading ? (
          <ShowPaper
            copy={{
              ...t.paper,
              shown: t.paper.shown(nameIn(you, reading)),
              toldAtOnce: t.paper.toldAtOnce(nameIn(you, reading)),
              failed: dialCopy.failed,
            }}
            lang={lang}
            elderId={elder.id}
            sample={sample}
          />
        ) : null}
        {/* The second way in. It shows only once her page has asked and been told the operator is free. */}
        {t.operator && OPERATOR_LANGS[lang] ? (
          <OperatorTalk
            copy={{
              ...t.operator,
              sending: dialCopy.sending,
              sent: dialCopy.sent,
              micBlocked: dialCopy.micBlocked,
              notHeard: dialCopy.notHeard,
              failed: dialCopy.failed,
            }}
            lang={lang}
            languageName={OPERATOR_LANGS[lang]}
            elderId={elder.id}
          />
        ) : null}
      </div>

      {sample ? <TourGuide page="elder" lang={lang} elderId={elder.id} elderName={elder.name.en} /> : null}

      <footer className="mx-auto w-full max-w-3xl px-5 pb-8 sm:px-8">
        <p className="flex items-center justify-center gap-3 rounded-2xl border border-line bg-card px-5 py-4 text-center text-lg text-ink-soft shadow-card">
          <ShieldIcon size={24} className="shrink-0 text-leaf" />
          {t.safety}
        </p>
      </footer>
    </>
  );
}
