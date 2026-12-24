import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DialLoader } from "@/components/motion/DialLoader";
import { UI_LANGS, isUiLang } from "@/lib/i18n";

/** Every screen exists once per reading language: /en/family, /hi/family and so on. */
export function generateStaticParams() {
  return UI_LANGS.map((lang) => ({ lang }));
}

export default function LanguageLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  return (
    <Suspense fallback={<DialLoader label="" className="flex-1" />}>
      <InLanguage params={params}>{children}</InLanguage>
    </Suspense>
  );
}

async function InLanguage({
  children,
  params,
}: Pick<LayoutProps<"/[lang]">, "children" | "params">) {
  const { lang } = await params;
  if (!isUiLang(lang)) notFound();
  // Marks the whole screen with its language, for fonts, line spacing and screen readers.
  return (
    <div lang={lang} className="flex min-h-dvh flex-1 flex-col">
      {children}
    </div>
  );
}
