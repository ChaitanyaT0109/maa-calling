"use client";

import { DialMark } from "@/components/brand/DialMark";
import { Button, ButtonLink } from "@/components/ui/Button";

/** Something broke while a page was being made. Offer one more try. */
export default function PageError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="muggu flex min-h-dvh flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <DialMark size={104} className="text-kumkum" />
      <p className="mt-8 text-xs font-semibold uppercase tracking-[0.2em] text-marigold-deep">
        Line trouble
      </p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
        The line dropped.
      </h1>
      <p className="mt-4 max-w-md text-lg leading-8 text-ink-soft">
        Something went wrong on our side. Nothing you sent is lost. Please try
        once more.
      </p>
      <div className="mt-9 flex flex-col gap-3 sm:flex-row">
        <Button variant="solid" size="lg" onClick={retry}>
          Try again
        </Button>
        <ButtonLink href="/" variant="outline" size="lg">
          Back to the start
        </ButtonLink>
      </div>
    </main>
  );
}
