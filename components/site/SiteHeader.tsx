import { Logo } from "@/components/brand/Logo";
import { NavLink } from "@/components/motion/NavLink";
import { nameIn } from "@/lib/domain/display";
import { elders } from "@/lib/fixtures/family";
import { DEFAULT_UI_LANG, getStrings, type UiLang } from "@/lib/i18n";
import { LanguageMenu } from "./LanguageMenu";

/** Short labels on a phone, full labels from tablet width up. */
function Label({ short, full }: { short: string; full: string }) {
  return (
    <>
      <span className="sm:hidden">{short}</span>
      <span className="hidden sm:inline">{full}</span>
    </>
  );
}

export function SiteHeader({ lang = DEFAULT_UI_LANG }: { lang?: UiLang }) {
  const t = getStrings(lang);
  const elder = elders[0];
  const elderName = nameIn(elder, lang);
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
        <Logo />
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-6">
          <nav
            aria-label="Main"
            className="flex items-center gap-2.5 whitespace-nowrap sm:gap-6"
          >
            <NavLink href={`/${lang}/family`}>
              <Label short={t.nav.familyShort} full={t.nav.family} />
            </NavLink>
            {/* Her screen opens in the language you are reading in: English unless you chose another. */}
            <span className="hidden md:inline-flex">
              <NavLink href={`/${lang}/call/${elder.id}`}>
                {t.nav.elderPhone(elderName)}
              </NavLink>
            </span>
            {/* On a phone the radio is reached from the family page. */}
            <span className="hidden sm:inline-flex">
              <NavLink href={`/${lang}/radio`}>{t.nav.radio}</NavLink>
            </span>
          </nav>
          <LanguageMenu current={lang} label={t.nav.language} />
        </div>
      </div>
    </header>
  );
}
