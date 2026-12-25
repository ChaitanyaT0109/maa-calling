import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RadioCard } from "@/components/family/RadioCard";
import { DialLoader } from "@/components/motion/DialLoader";
import { SidesSwitch } from "@/components/site/SidesSwitch";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { elders, family } from "@/lib/fixtures/family";
import { getStrings, isUiLang } from "@/lib/i18n";

export const metadata: Metadata = { title: "Sunday family radio" };

export default function RadioPage({ params }: PageProps<"/[lang]/radio">) {
  return (
    <Suspense fallback={<DialLoader className="flex-1" />}>
      <Radio params={params} />
    </Suspense>
  );
}

async function Radio({ params }: Pick<PageProps<"/[lang]/radio">, "params">) {
  const { lang } = await params;
  if (!isUiLang(lang)) notFound();
  const t = getStrings(lang);

  return (
    <>
      <SiteHeader lang={lang} tabs />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-20 pt-8 sm:px-8 sm:pt-12">
        <div className="mb-8">
          <SidesSwitch lang={lang} you={family.you} elder={elders[0]} side="family" />
        </div>
        <header className="animate-rise">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-marigold-deep">
            {t.radio.eyebrow}
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold !leading-tight tracking-tight sm:text-5xl">
            {t.radio.title}
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-8 text-ink-soft">
            {t.radio.intro}
          </p>
        </header>

        <div className="mt-10 animate-rise" style={{ animationDelay: "120ms" }}>
          <RadioCard bulletin={family.bulletin} lang={lang} showScript />
        </div>

        <p
          className="mt-6 animate-rise text-sm leading-6 text-ink-faint"
          style={{ animationDelay: "200ms" }}
        >
          {t.radio.tagsNote}
        </p>
        <p
          className="mt-3 animate-rise text-sm leading-6 text-ink-faint"
          style={{ animationDelay: "240ms" }}
        >
          {t.radio.sampleNote}
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
