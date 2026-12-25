import type { Metadata } from "next";
import { DialMark } from "@/components/brand/DialMark";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "This line is not connected" };

/** A wrong address: say so in the product's own voice, and offer the way back. */
export default function NotFound() {
  return (
    <main className="muggu flex min-h-dvh flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <DialMark size={104} className="text-kumkum" />
      <p className="mt-8 text-xs font-semibold uppercase tracking-[0.2em] text-marigold-deep">
        Wrong number
      </p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
        This line is not connected.
      </h1>
      <p className="mt-4 max-w-md text-lg leading-8 text-ink-soft">
        The operator could not find the page you asked for. The exchange is
        still open.
      </p>
      <div className="mt-9 flex flex-col gap-3 sm:flex-row">
        <ButtonLink href="/" variant="solid" size="lg">
          Back to the start
        </ButtonLink>
        <ButtonLink href="/en/family" variant="outline" size="lg">
          Open the family page
        </ButtonLink>
      </div>
    </main>
  );
}
