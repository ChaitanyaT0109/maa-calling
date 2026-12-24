import type { Metadata } from "next";
import { RadioCard } from "@/components/family/RadioCard";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { family } from "@/lib/fixtures/family";

export const metadata: Metadata = { title: "Sunday family radio" };

export default function RadioPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-20 pt-10 sm:px-8 sm:pt-14">
        <header className="animate-rise">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-marigold-deep">
            Every Sunday
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            The family radio
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-8 text-ink-soft">
            The week&apos;s family news in ninety seconds, written from what
            everyone shared and read aloud with feeling. The operator plays it
            to the elders on Sunday; everyone else can listen here.
          </p>
        </header>

        <div className="mt-10 animate-rise" style={{ animationDelay: "120ms" }}>
          <RadioCard bulletin={family.bulletin} showScript />
        </div>

        <p
          className="mt-6 animate-rise text-sm leading-6 text-ink-faint"
          style={{ animationDelay: "200ms" }}
        >
          Small tags such as &quot;happy&quot; or &quot;whisper&quot; are
          directions to the voice. They are performed, never read out.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
