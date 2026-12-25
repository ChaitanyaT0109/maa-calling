import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/brand/Logo";
import { OperatorDial } from "@/components/elder/OperatorDial";
import { DialLoader } from "@/components/motion/DialLoader";
import { LanguageMenu } from "@/components/site/LanguageMenu";
import { ShieldIcon } from "@/components/ui/Icons";
import { nameIn } from "@/lib/domain/display";
import { elders, family } from "@/lib/fixtures/family";
import { UI_LANGS, getStrings, isUiLang } from "@/lib/i18n";

export const metadata: Metadata = { title: "Talk to the operator" };

export function generateStaticParams() {
  return UI_LANGS.flatMap((lang) =>
    elders.map((elder) => ({ lang, elder: elder.id })),
  );
}

/**
 * The elder's screen. It opens in the elder's own language; the menu in the
 * corner is there to show the same screen in the other languages the
 * operator speaks.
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
  const elder = elders.find((member) => member.id === elderId);
  if (!elder || !isUiLang(lang)) notFound();

  const t = getStrings(lang);
  // Only plain strings can cross to the client component.
  const dialCopy = {
    press: t.elder.press,
    pressHint: t.elder.pressHint,
    dialling: t.elder.dialling,
    listening: t.elder.listening,
    listeningHint: t.elder.listeningHint,
    hangUp: t.elder.hangUp,
    sending: t.elder.sending,
    sent: t.elder.sent(nameIn(family.you, lang)),
    micBlocked: t.elder.micBlocked,
    notHeard: t.elder.notHeard,
    failed: t.elder.failed,
  };

  return (
    <>
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-5 py-5 sm:px-8">
        <Logo />
        <LanguageMenu current={lang} label={t.nav.language} />
      </header>

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 py-6 sm:px-8">
        <p className="mb-8 animate-rise font-display text-2xl text-ink-soft sm:text-3xl">
          {t.elder.greeting(elder.name[lang])}
        </p>
        <OperatorDial copy={dialCopy} lang={lang} elderId={elder.id} />
      </div>

      <footer className="mx-auto w-full max-w-3xl px-5 pb-8 sm:px-8">
        <p className="flex items-center justify-center gap-3 rounded-2xl border border-line bg-card px-5 py-4 text-center text-lg text-ink-soft shadow-card">
          <ShieldIcon size={24} className="shrink-0 text-leaf" />
          {t.elder.safety}
        </p>
      </footer>
    </>
  );
}
