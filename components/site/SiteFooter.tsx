import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

export function SiteFooter() {
  return (
    <footer className="grain mt-auto bg-leaf text-paper">
      <div className="muggu-light">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 py-12 sm:px-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-md">
            <Logo onDark />
            <p className="mt-4 leading-7 text-paper/75">
              An AI operator whose only job is to get two people talking, then
              get off the line.
            </p>
          </div>
          <div className="text-sm leading-7 text-paper/70">
            <p>
              Built with nine Sarvam products: Saaras, 105B, Prism, Mayura,
              Bulbul, Dictate, Document AI, Voice Agents and Token Factory.
            </p>
            <p>Sarvam Year-End Hackathon 2026, Call Family More track.</p>
            <p className="mt-2 text-paper/50">
              The family shown here is made up. Nobody on these pages is real.
            </p>
            <p className="mt-3">
              <Link
                href="/privacy"
                className="inline-flex min-h-10 items-center font-semibold text-paper underline underline-offset-4 hover:text-marigold"
              >
                Privacy Policy
              </Link>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
