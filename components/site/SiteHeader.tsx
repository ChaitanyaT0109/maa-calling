import { Logo } from "@/components/brand/Logo";
import { NavLink } from "@/components/motion/NavLink";
import { LetterIcon, PeopleIcon, PhoneIcon, RadioIcon } from "@/components/ui/Icons";
import { nameIn } from "@/lib/domain/display";
import type { Member } from "@/lib/domain/types";
import { elders } from "@/lib/fixtures/family";
import { DEFAULT_UI_LANG, getStrings, type UiLang } from "@/lib/i18n";
import { tabPath, type TabId } from "@/lib/nav/tabs";
import { AccountLink } from "./AccountLink";
import { LanguageMenu } from "./LanguageMenu";
import { TabBar } from "./TabBar";

/** Short labels on a phone, full labels from tablet width up. */
function Label({ short, full }: { short: string; full: string }) {
  return (
    <>
      <span className="sm:hidden">{short}</span>
      <span className="hidden sm:inline">{full}</span>
    </>
  );
}

export function SiteHeader({
  lang = DEFAULT_UI_LANG,
  elder = elders[0],
  sample = true,
  tabs = false,
}: {
  lang?: UiLang;
  /** Whose dial the header offers. Only the sample family's can be opened from here. */
  elder?: Member;
  /** False inside a real family, where her dial lives on her own phone. */
  sample?: boolean;
  /** On the family side: the four tabs, in the header from tablet width up and in a bar on a phone. */
  tabs?: boolean;
}) {
  const t = getStrings(lang);
  const elderName = nameIn(elder, lang);
  // The bulletin is the sample family's, so a real family has three tabs for now.
  const shown: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "today" as const, label: t.nav.today, icon: <LetterIcon size={22} /> },
    { id: "people" as const, label: t.nav.people, icon: <PeopleIcon size={22} /> },
    { id: "calls" as const, label: t.nav.calls, icon: <PhoneIcon size={21} /> },
    { id: "radio" as const, label: t.nav.radio, icon: <RadioIcon size={22} /> },
  ].filter((tab) => sample || tab.id !== "radio");

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <Logo />
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-6">
            {tabs ? (
              <nav aria-label={t.nav.tabs} className="hidden items-center gap-6 whitespace-nowrap sm:flex">
                {shown.map((tab) => (
                  <NavLink key={tab.id} href={tabPath(tab.id, lang)} exact>
                    {tab.label}
                  </NavLink>
                ))}
              </nav>
            ) : (
              <nav aria-label="Main" className="flex items-center gap-2.5 whitespace-nowrap sm:gap-6">
                {/* On a narrow phone the page's own buttons lead there, and the header keeps to what fits. */}
                <span className="inline-flex max-[419px]:hidden">
                  <NavLink href={`/${lang}/family`}>
                    <Label short={t.nav.familyShort} full={t.nav.family} />
                  </NavLink>
                </span>
                {/* Her screen opens in the language you are reading in: English unless you chose another. */}
                {sample ? (
                  <span className="hidden md:inline-flex">
                    <NavLink href={`/${lang}/call/${elder.id}`}>{t.nav.elderPhone(elderName)}</NavLink>
                  </span>
                ) : null}
                <span className="hidden sm:inline-flex">
                  <NavLink href={`/${lang}/radio`}>{t.nav.radio}</NavLink>
                </span>
              </nav>
            )}
            <AccountLink signIn={t.nav.signIn} />
            <LanguageMenu current={lang} label={t.nav.language} compact={!tabs} />
          </div>
        </div>
      </header>
      {tabs ? <TabBar lang={lang} tabs={shown} label={t.nav.tabs} /> : null}
    </>
  );
}
