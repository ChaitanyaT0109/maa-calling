const steps = [
  {
    title: "Leave word with the operator",
    body: "Amma calls one number from any phone and talks in Telugu or Hindi. No app, no typing.",
  },
  {
    title: "The call card",
    body: "You hear her real voice, read a translation, and see three things to ask her about.",
  },
  {
    title: "Send word home",
    body: "Reply in English. She hears it in her own language on her next call.",
  },
  {
    title: "Sunday family radio",
    body: "A 90 second bulletin of the week's family news, performed aloud for everyone.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-12 px-6 py-16 sm:py-24">
      <header className="flex flex-col gap-5">
        <p className="text-sm font-medium uppercase tracking-widest text-amber-700 dark:text-amber-400">
          Trunk Call
        </p>
        <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          The operator is back, and this time she speaks your mother&apos;s
          language.
        </h1>
        <p className="max-w-2xl text-lg leading-8 text-zinc-600 dark:text-zinc-400">
          Families once booked a trunk call through an operator and waited to be
          connected. Trunk Call brings her back as an AI whose only job is to
          get two people talking, then get off the line.
        </p>
      </header>

      <ol className="grid gap-4 sm:grid-cols-2">
        {steps.map((step, index) => (
          <li
            key={step.title}
            className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800"
          >
            <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
              {index + 1}
            </p>
            <h2 className="mt-1 text-lg font-semibold">{step.title}</h2>
            <p className="mt-2 leading-7 text-zinc-600 dark:text-zinc-400">
              {step.body}
            </p>
          </li>
        ))}
      </ol>

      <footer className="text-sm leading-6 text-zinc-500">
        In progress. Built with Sarvam Voice Agents, Saaras, Sarvam 105B, Prism,
        Mayura and Bulbul for the Sarvam Year-End Hackathon, Call Family More
        track.
      </footer>
    </main>
  );
}
