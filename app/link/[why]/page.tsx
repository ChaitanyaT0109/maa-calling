import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DialMark } from "@/components/brand/DialMark";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "This link cannot be used" };

const WHY = {
  used: {
    title: "This link has already been used.",
    body: "Each link lets one phone in, once. If this is your phone, open the app from the same message again. If it is a new phone, ask the person who sent it for a fresh link.",
  },
  expired: {
    title: "This link has run out.",
    body: "A link works for seven days. Ask the person who sent it for a fresh one. It takes them a few seconds.",
  },
  cancelled: {
    title: "This link was cancelled.",
    body: "A newer link was made after this one. Look for the latest message, or ask for a fresh link.",
  },
  unknown: {
    title: "This link is not one of ours.",
    body: "It may have been cut short when it was copied. Ask the person who sent it to send it again.",
  },
} as const;

export function generateStaticParams() {
  return Object.keys(WHY).map((why) => ({ why }));
}

/** A link that cannot be used: say why in plain words, and what to do next. */
export default function LinkProblem({ params }: PageProps<"/link/[why]">) {
  // The reason is read from the address, so the page waits for it inside a boundary.
  return (
    <Suspense fallback={<main className="muggu min-h-dvh flex-1" />}>
      <Why params={params} />
    </Suspense>
  );
}

async function Why({ params }: Pick<PageProps<"/link/[why]">, "params">) {
  const { why } = await params;
  if (!(why in WHY)) notFound();
  const { title, body } = WHY[why as keyof typeof WHY];
  return (
    <main className="muggu flex min-h-dvh flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <DialMark size={104} className="text-kumkum" />
      <p className="mt-8 text-xs font-semibold uppercase tracking-[0.2em] text-marigold-deep">Your link</p>
      <h1 className="mt-3 max-w-xl font-display text-4xl font-semibold !leading-tight tracking-tight sm:text-5xl">
        {title}
      </h1>
      <p className="mt-4 max-w-md text-lg leading-8 text-ink-soft">{body}</p>
      <p className="mt-3 max-w-md text-base leading-7 text-ink-faint">
        The operator never asks for an OTP, a PIN or money, and neither does anyone sending you a link.
      </p>
      <div className="mt-9">
        <ButtonLink href="/" variant="outline" size="lg">
          Back to the start
        </ButtonLink>
      </div>
    </main>
  );
}
