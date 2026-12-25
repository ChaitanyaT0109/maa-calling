import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { QuietPhone } from "@/components/art/QuietPhone";
import { Avatar } from "@/components/family/Avatar";
import { FamilyRing } from "@/components/family/FamilyRing";
import { WeekBlock } from "@/components/family/WeekBlock";
import { DialLoader } from "@/components/motion/DialLoader";
import { SidesSwitch } from "@/components/site/SidesSwitch";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { ClockIcon } from "@/components/ui/Icons";
import { lineFor, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { nameIn } from "@/lib/domain/display";
import { receivedLabel } from "@/lib/domain/when";
import { familyFor } from "@/lib/family/resolve";
import { getStrings, isUiLang } from "@/lib/i18n";
import { familiesReady } from "@/lib/people/ready";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Calls" };

export default function CallsPage({ params }: PageProps<"/[lang]/family/calls">) {
  return (
    <Suspense fallback={<DialLoader className="flex-1" />}>
      <Calls params={params} />
    </Suspense>
  );
}

async function Calls({ params }: Pick<PageProps<"/[lang]/family/calls">, "params">) {
  const { lang } = await params;
  if (!isUiLang(lang)) notFound();
  const t = getStrings(lang);

  // The count is read when they ask for it, never baked in.
  await connection();
  const now = new Date();
  const who = await whoIs();
  if (who.kind === "member" && !may(who, "read-family")) {
    redirect(`/${who.member.lang}/call/${who.member.id}`);
  }
  if (who.kind === "account") redirect("/start");
  const view = await familyFor(who);
  const family = await getStore().snapshot(await lineFor(who), now, view.base);
  const memberById = (id: string) => view.byId(id) ?? view.you;
  const canSetUp = view.sample && (await familiesReady());

  return (
    <>
      <SiteHeader lang={lang} elder={view.elders[0]} sample={view.sample} tabs />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-20 pt-8 sm:px-8 sm:pt-12">
        {view.sample && view.elders[0] ? (
          <div className="mb-8">
            <SidesSwitch lang={lang} you={family.you} elder={view.elders[0]} side="family" setUp={canSetUp} />
          </div>
        ) : null}
        <header className="animate-rise">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-marigold-deep">{t.calls.eyebrow}</p>
          <h1 className="mt-3 font-display text-4xl font-semibold !leading-tight tracking-tight sm:text-5xl">
            {t.calls.title}
          </h1>
        </header>

        <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <div className="space-y-8">
            <WeekBlock week={family.week} lang={lang} delayMs={80} />

            <section aria-labelledby="counted" className="animate-rise" style={{ animationDelay: "160ms" }}>
              <h2 id="counted" className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint">
                {t.calls.listTitle}
              </h2>
              {family.calls.length > 0 ? (
                <ul className="mt-4 divide-y divide-line/70 rounded-card border border-line bg-card shadow-card">
                  {family.calls.map((call) => {
                    const member = memberById(call.withId);
                    const name = nameIn(member, lang);
                    return (
                      <li key={call.id} className="flex items-center gap-3.5 px-5 py-4 sm:px-6">
                        <Avatar member={member} size="sm" label={name} />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold">{name}</p>
                          <p className="text-sm text-ink-faint">{receivedLabel(new Date(call.at), now)[lang]}</p>
                        </div>
                        <p className="shrink-0 rounded-full bg-leaf-tint px-3 py-1 text-sm font-semibold text-leaf">
                          {t.calls.minutes(call.minutes)}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="mt-4 rounded-card border border-dashed border-line bg-card p-8 text-center shadow-card sm:p-12">
                  <QuietPhone className="mx-auto" />
                  <h3 className="mt-4 font-display text-2xl font-semibold !leading-snug tracking-tight">
                    {t.calls.noneTitle}
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-lg leading-8 text-ink-soft">{t.calls.noneBody}</p>
                </div>
              )}
            </section>
          </div>

          <aside className="space-y-6">
            <section
              className="animate-rise rounded-card border border-line bg-card p-6 shadow-card"
              style={{ animationDelay: "200ms" }}
              aria-labelledby="due"
            >
              <h2 id="due" className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint">
                {t.calls.dueTitle}
              </h2>
              <div className="mt-5">
                <FamilyRing bonds={family.bonds} members={family.members} lang={lang} />
              </div>
            </section>

            {family.booked.length > 0 ? (
              <section
                className="animate-rise rounded-card border border-line bg-card p-6 shadow-card"
                style={{ animationDelay: "260ms" }}
                aria-labelledby="booked"
              >
                <h2 id="booked" className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint">
                  {t.family.promisedTitle}
                </h2>
                <ul className="mt-4 space-y-4">
                  {family.booked.map((call) => (
                    <li key={call.id} className="flex gap-3.5">
                      <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-marigold-tint text-marigold-deep">
                        <ClockIcon size={20} />
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold">{nameIn(memberById(call.withId), lang)}</p>
                        <p className="text-sm text-ink-soft">{call.when[lang]}</p>
                        <p className="mt-1 font-display text-[0.95rem] italic text-ink-soft">{call.plan[lang]}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
