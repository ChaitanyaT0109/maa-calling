import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/brand/Logo";
import { OperatorDial } from "@/components/elder/OperatorDial";
import { DialLoader } from "@/components/motion/DialLoader";
import { ShieldIcon } from "@/components/ui/Icons";
import { elders } from "@/lib/fixtures/family";

export const metadata: Metadata = { title: "Talk to the operator" };

export function generateStaticParams() {
  return elders.map((elder) => ({ elder: elder.id }));
}

/** Everything the elder reads is in their own language, and there is little of it. */
const COPY = {
  "te-IN": {
    lang: "te",
    greeting: (name: string) => `నమస్కారం, ${name}`,
    press: "ఆపరేటర్‌తో మాట్లాడండి",
    pressHint: "ఒక్కసారి నొక్కండి. మీ మాట మీ పిల్లలకు మీ గొంతులోనే చేరుతుంది.",
    dialling: "కలుపుతున్నాను…",
    listening: "చెప్పండి, వింటున్నాను",
    listeningHint: "మాట్లాడటం అయ్యాక మళ్ళీ ఒకసారి నొక్కండి.",
    hangUp: "కాల్ ముగించండి",
    safety: "ఆపరేటర్ ఎప్పుడూ OTP, పిన్ నంబర్, డబ్బులు అడగదు.",
  },
  "hi-IN": {
    lang: "hi",
    greeting: (name: string) => `नमस्ते, ${name}`,
    press: "ऑपरेटर से बात कीजिए",
    pressHint: "एक बार दबाइए। आपकी बात आपके बच्चों तक आपकी ही आवाज़ में पहुँचेगी।",
    dialling: "जोड़ रही हूँ…",
    listening: "बोलिए, मैं सुन रही हूँ",
    listeningHint: "बात पूरी होने पर एक बार फिर दबाइए।",
    hangUp: "कॉल समाप्त कीजिए",
    safety: "ऑपरेटर कभी OTP, पिन नंबर या पैसे नहीं माँगती।",
  },
} as const;

export default function ElderCallPage({ params }: PageProps<"/call/[elder]">) {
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
}: Pick<PageProps<"/call/[elder]">, "params">) {
  const { elder: elderId } = await params;
  const elder = elders.find((member) => member.id === elderId);
  if (!elder) notFound();

  const copy = elder.lang === "hi-IN" ? COPY["hi-IN"] : COPY["te-IN"];
  // Only plain strings can cross to the client component.
  const dialCopy = {
    press: copy.press,
    pressHint: copy.pressHint,
    dialling: copy.dialling,
    listening: copy.listening,
    listeningHint: copy.listeningHint,
    hangUp: copy.hangUp,
  };

  return (
    <>
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <p lang={copy.lang} className="font-display text-xl text-ink-soft">
          {copy.greeting(elder.nativeName)}
        </p>
      </header>

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 py-8 sm:px-8">
        <OperatorDial copy={dialCopy} lang={copy.lang} />
      </div>

      <footer className="mx-auto w-full max-w-3xl px-5 pb-8 sm:px-8">
        <p
          lang={copy.lang}
          className="flex items-center justify-center gap-3 rounded-2xl border border-line bg-card px-5 py-4 text-center text-lg text-ink-soft shadow-card"
        >
          <ShieldIcon size={24} className="shrink-0 text-leaf" />
          {copy.safety}
        </p>
      </footer>
    </>
  );
}
