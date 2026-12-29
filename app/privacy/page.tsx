import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "What Maa Calling collects, why, who handles it, how long it is kept, and how to have it corrected or deleted.",
};

/**
 * The privacy policy. Every statement here was checked against the code and
 * the providers' own pages on the date below (docs/checks.md has the notes).
 * When the code changes what is kept or sent, this page changes with it, and
 * the change is listed in section 15.
 */
const EFFECTIVE = "28 December 2026";
const UPDATED = "29 December 2026";
const VERSION = "1.2";
const OPERATOR = "Chaitanya Thogata";
/** Where a privacy request goes. A public page, so the policy asks for no personal details in the first message. */
const CONTACT_URL = "https://github.com/ChaitanyaT0109/maa-calling/issues/new?title=Privacy+request";
const CONTACT_LABEL = "github.com/ChaitanyaT0109/maa-calling/issues";

const sections = [
  ["who", "Who we are and what this policy covers"],
  ["words", "Words used in this policy"],
  ["collect", "Information we collect"],
  ["use", "How we use information"],
  ["voice", "Voice recordings and AI"],
  ["share", "Who we share information with"],
  ["where", "Where information is kept"],
  ["keep", "How long we keep information"],
  ["protect", "How we protect information"],
  ["children", "Children"],
  ["elders", "Elders, and people who need help to agree"],
  ["rights", "Your rights and choices"],
  ["links", "Links to other services"],
  ["cookies", "Cookies and browser storage"],
  ["changes", "Changes to this policy"],
  ["contact", "Contact and complaints"],
] as const;

type SectionId = (typeof sections)[number][0];

function Section({ id, children }: { id: SectionId; children: React.ReactNode }) {
  const index = sections.findIndex(([key]) => key === id);
  return (
    <section id={id} className="scroll-mt-24 border-t border-line pt-9">
      <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-[1.7rem]">
        <span className="mr-2 text-marigold-deep">{index + 1}.</span>
        {sections[index][1]}
      </h2>
      <div className="mt-4 space-y-4 text-[1.02rem] leading-8 text-ink-soft">{children}</div>
    </section>
  );
}

/** A table on a laptop; on a phone each row becomes a small card with its labels, so nothing scrolls sideways. */
function Rows({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-card text-[0.95rem] leading-7">
      <div
        className="hidden gap-4 border-b border-line bg-paper-deep px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-ink-faint md:grid"
        style={{ gridTemplateColumns: `repeat(${head.length}, minmax(0, 1fr))` }}
      >
        {head.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      {rows.map((row, at) => (
        <div
          key={at}
          className="grid gap-x-4 gap-y-2 border-b border-line px-5 py-4 last:border-b-0 md:[grid-template-columns:var(--cols)]"
          style={{ "--cols": `repeat(${head.length}, minmax(0, 1fr))` } as React.CSSProperties}
        >
          {row.map((cell, column) => (
            <div key={column} className={column === 0 ? "font-semibold text-ink" : ""}>
              {column > 0 ? (
                <span className="mr-2 text-xs font-semibold uppercase tracking-[0.1em] text-ink-faint md:hidden">
                  {head[column]}:
                </span>
              ) : null}
              {cell}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

const Code = ({ children }: { children: React.ReactNode }) => (
  <code className="rounded bg-paper-deep px-1.5 py-0.5 text-[0.9em] text-ink">{children}</code>
);

function Contents() {
  return (
    <ol className="space-y-1.5 text-[0.95rem] leading-6">
      {sections.map(([id, title], index) => (
        <li key={id}>
          <a href={`#${id}`} className="inline-flex min-h-8 items-center text-ink-soft underline-offset-4 hover:text-ink hover:underline">
            <span className="mr-2 w-5 shrink-0 text-ink-faint">{index + 1}.</span>
            {title}
          </a>
        </li>
      ))}
    </ol>
  );
}

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="muggu flex-1">
        <div className="mx-auto w-full max-w-6xl px-5 pb-24 pt-12 sm:px-8 lg:pt-16">
          <header className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-marigold-deep">Legal</p>
            <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Privacy Policy</h1>
            <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-1 text-sm text-ink-faint">
              <div className="flex gap-2">
                <dt>Effective</dt>
                <dd className="font-semibold text-ink-soft">{EFFECTIVE}</dd>
              </div>
              <div className="flex gap-2">
                <dt>Last updated</dt>
                <dd className="font-semibold text-ink-soft">{UPDATED}</dd>
              </div>
              <div className="flex gap-2">
                <dt>Version</dt>
                <dd className="font-semibold text-ink-soft">{VERSION}</dd>
              </div>
            </dl>
          </header>

          <div className="mt-10 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-14">
            <aside className="lg:sticky lg:top-24 lg:self-start">
              <details className="rounded-card border border-line bg-card px-5 py-3 lg:hidden">
                <summary className="flex min-h-10 cursor-pointer items-center font-semibold">Contents</summary>
                <nav aria-label="Contents" className="pb-2 pt-2">
                  <Contents />
                </nav>
              </details>
              <nav aria-label="Contents" className="hidden lg:block">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-ink-faint">Contents</p>
                <Contents />
              </nav>
            </aside>

            <article className="mt-8 max-w-3xl space-y-10 lg:mt-0">
              <div className="rounded-card bg-leaf p-6 text-paper sm:p-8">
                <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-marigold">In short</h2>
                <ul className="mt-4 space-y-3 leading-7 text-paper/90">
                  <li>Maa Calling carries voice messages between an elder and her family. We keep those messages so the family can hear and read them.</li>
                  <li>We use them for that and nothing else. We do not sell personal data, show adverts, or track you across sites.</li>
                  <li>Her voice is never cloned, and no voiceprint is made to identify anyone.</li>
                  <li>Our AI provider, Sarvam AI, may use what is sent to it to improve its own models. Section 5 says what that covers.</li>
                  <li>We never ask anyone for a password, an OTP, a PIN, bank details or money.</li>
                  <li>The person who set a family up can delete the whole family on the People page, at once. Anyone can ask for a copy, a correction or deletion at any time. Section 12 says how.</li>
                </ul>
              </div>

              <Section id="who">
                <p>
                  Maa Calling is a free service made and run by {OPERATOR}, an individual in India (&quot;we&quot;, &quot;us&quot;). It is not a company. It began as an entry in the Sarvam Year-End Hackathon in December 2026, and it is still an early version.
                </p>
                <p>
                  This policy covers the website at maa-calling.vercel.app and everything on it: the elder&apos;s dial, the family pages, the sample family that anyone can try, and sign-in.
                </p>
                <p>
                  It does not cover the phone call a family member makes from their own phone. That call goes through the phone network and never passes through us.
                </p>
              </Section>

              <Section id="words">
                <Rows
                  head={["Word", "What it means here"]}
                  rows={[
                    ["Elder", "The parent or grandparent who leaves messages."],
                    ["Family member", "A relative who reads and answers them."],
                    ["Organiser", "The family member who set the family up and manages it."],
                    ["Message", "A voice recording an elder leaves, with the text and the card made from it."],
                    ["Personal data", "Any information about a person who can be identified from it."],
                  ]}
                />
              </Section>

              <Section id="collect">
                <h3 className="font-semibold text-ink">3.1 Information you give us</h3>
                <Rows
                  head={["What", "Details"]}
                  rows={[
                    ["Voice messages", "The recording an elder leaves on the dial, and the recording of her side of a talk with the operator."],
                    ["The words of a message", "The text of what she said, in her own script, and readings of it in English, Hindi, Telugu, Tamil and Kannada."],
                    ["Papers", "A photograph of a bill, notice, prescription or letter an elder chooses to show, a short summary of it with account numbers and similar details masked, and the sentence read aloud to her. The full text read off the page is not kept."],
                    ["Replies and promises", "What a family member writes or says in reply, the same in the elder's language, the recording made to read it to her, and the time of any call promised."],
                    ["Details of people", "First name, name in the elder's script, language, town, relationship, and gender (used only so that translations address a person correctly)."],
                    ["Phone number", "The elder's mobile number, only if the organiser adds it. It is used only for the Call button on family members' pages."],
                    ["Calls", "That a call happened, with whom, and for how many minutes, as the family member reports it. We do not record or listen to calls."],
                    ["Requests to join", "The first name and relationship typed by a relative who asks to join a family."],
                  ]}
                />
                <h3 className="pt-2 font-semibold text-ink">3.2 Information made from your messages</h3>
                <p>
                  When a message is read, the following are worked out from it and kept with it: things worth asking her about, a call time if she named one, things she says she needs, short facts worth remembering for later messages (these can include health matters she mentions, such as a knee that hurts), an estimate of how urgent the message is, and a word for her mood.
                </p>
                <h3 className="pt-2 font-semibold text-ink">3.3 Information collected automatically</h3>
                <Rows
                  head={["What", "Details"]}
                  rows={[
                    ["Sign-in record", "For each signed-in device: a general label such as \"Android phone\", when it signed in and when it was last used."],
                    ["Cookies", "Three, all strictly necessary. See section 14."],
                    ["Server logs", "Our hosting provider records requests to the site, which can include IP address and browser type. We do not store IP addresses in our database and do not use them to identify anyone."],
                    ["Use of AI services", "A record of each call to an AI service (which service, when, how much it cost), kept to control spending. It holds internal ids but no names and no message text."],
                  ]}
                />
                <h3 className="pt-2 font-semibold text-ink">3.4 Information from Google, if you sign in with Google</h3>
                <p>
                  We ask Google for your basic profile only. From it we read your first name and Google&apos;s id for your account. We keep the first name, and a one-way hash of the id so that we can recognise you next time. We do not ask for, receive or keep your email address, your password, your contacts or your profile picture.
                </p>
                <h3 className="pt-2 font-semibold text-ink">3.5 Information about other people</h3>
                <p>
                  A message or a paper may mention or show other people. Please leave and send only what you are content for your family to see.
                </p>
              </Section>

              <Section id="use">
                <p>
                  We process personal data with the agreement of the people it is about, given by using the service: setting up a family, opening a link, pressing the dial.
                </p>
                <Rows
                  head={["Purpose", "Information used"]}
                  rows={[
                    ["To carry an elder's message to her family as a card they can hear and read", "Voice messages, their words, details of people"],
                    ["To carry replies and call promises back to her, read aloud in her language", "Replies and promises, details of people"],
                    ["To read a paper to her and show the family what it says", "Papers"],
                    ["To suggest what to ask her, and to remember what she has said before", "Information made from messages"],
                    ["To tell the family when a message sounds urgent", "Information made from messages"],
                    ["To stop a message that asks her for a code, a PIN, bank details or money", "Replies, papers"],
                    ["To let the right people in and keep everyone else out", "Sign-in record, cookies, information from Google"],
                    ["To keep the service running, safe and within its budget", "Server logs, use of AI services"],
                  ]}
                />
                <p>
                  We do not use personal data for advertising, for marketing profiles, or for sale. We make no decision about anyone by automated means that has a legal or similarly serious effect. The urgency estimate only changes how a card is shown to her own family.
                </p>
              </Section>

              <Section id="voice">
                <p>Messages are processed by AI models so that they can be written down, read, translated and spoken:</p>
                <ul className="list-disc space-y-2 pl-6">
                  <li>A recording is sent to a speech-to-text model to be written down.</li>
                  <li>The text, with the first names, relationship and town of the people involved, is sent to a language model to make the card.</li>
                  <li>Replies are translated and turned into speech by further models.</li>
                  <li>A photograph of a paper is sent to a document-reading model.</li>
                  <li>In a talk with the operator, the sound travels directly between the elder&apos;s browser and the voice agent.</li>
                </ul>
                <p>All of these models are provided by Sarvam AI, which says they run in India (section 6).</p>
                <p>
                  We do not clone any voice. We do not make or keep a voiceprint, and we do not use a voice to identify anyone. We do not use your messages to train any model of our own.
                </p>
                <p>
                  Sarvam AI keeps its own copies of what is sent to it, under its own terms. Our Sarvam account has a setting that lets Sarvam use that content to improve its models, and it is switched on (read on 28 December 2026). So the recordings, text and photographs sent to Sarvam may be used by Sarvam for that purpose. If you are not content with this, please do not leave messages on this service.
                </p>
                <p>
                  AI makes mistakes. A reading or a translation may be wrong. Her own recording is always kept beside it, so that the family can hear what she actually said.
                </p>
              </Section>

              <Section id="share">
                <p>
                  We do not sell personal data. We share it only with the service providers that run the service for us, and only as far as each one needs:
                </p>
                <Rows
                  head={["Provider", "What it does", "What it receives", "Where"]}
                  rows={[
                    ["Sarvam AI", "Speech to text, reading, translation, text to speech, document reading, the voice operator", "Recordings, message and reply text, first names, relationship and town, photographs of papers", "India, according to Sarvam"],
                    ["Supabase", "Database and file storage", "Everything in sections 3.1 and 3.2, and the sign-in record", "Mumbai, India"],
                    ["Vercel", "Hosts and serves the website", "Every request to the site, including IP address and browser type", "Our code runs in Mumbai. Vercel's own systems are mainly in the United States"],
                    ["Google", "Sign-in, only if you choose it", "That you signed in to Maa Calling", "Worldwide"],
                  ]}
                />
                <p>Phone numbers are never sent to Sarvam AI or to Google.</p>
                <p>
                  Within a family: family members can see an elder&apos;s messages, papers and phone number, and each other&apos;s first names. An elder&apos;s own device can only leave and hear messages. It cannot open the family pages.
                </p>
                <p>We may also disclose information if the law requires it, and will tell the family concerned unless the law forbids that.</p>
              </Section>

              <Section id="where">
                <p>
                  Our database and files are in Mumbai, and our code runs in Mumbai. Two providers may process limited information outside India: Vercel (request logs) and Google (the fact of a sign-in). We do not send messages, recordings or papers outside India.
                </p>
              </Section>

              <Section id="keep">
                <p>
                  The person who set a family up can delete it on the People page. What visitors leave on the sample family is cleared automatically. Anything else is deleted by hand when you ask (section 12). Neither kind of deletion reaches the copies Sarvam AI keeps on its own side. This table says how long each kind of information is kept:
                </p>
                <Rows
                  head={["Information", "Kept for"]}
                  rows={[
                    ["A family's messages, recordings, papers, replies, promises and details", "Until the organiser deletes the family on the People page. That removes all of them at once, with the stored recordings and photographs, the people, their links, their sign-ins and their accounts, and it cannot be undone. A single message, or one person's part, is deleted by hand within 30 days of being asked."],
                    ["An elder's phone number", "Until the organiser removes it, which they can do at any time on the People page."],
                    ["The sample family: anything a visitor leaves while trying the site", "About 30 days from when it was left. A clean-up runs twice a day and removes sample messages, recordings and photographs older than that. Your browser forgets its link to them after 30 days as well."],
                    ["Sign-in records", "A session stops working 90 days after it was last used."],
                    ["A link sent to a person", "7 days, or until it is used or replaced."],
                    ["A spoken reply, before it is written down", "Not kept."],
                    ["A reply that was stopped for asking for a code or money", "Not kept."],
                    ["Copies held by Sarvam AI: talks with the voice operator", "Sarvam keeps the recording and the transcript of each talk for 24 months. That is the period set in our account."],
                    ["Copies held by Sarvam AI: everything else", "Sarvam's documents say photographs sent for reading are kept for 45 days, and that other content is kept until the account holder sets a period. Our account offers no setting for that, so we cannot give a shorter one."],
                    ["Hosting request logs", "About one hour, as Vercel sets for our plan."],
                  ]}
                />
                <p>If the service closes, all personal data will be deleted within 30 days, and a notice will be placed on the site first.</p>
              </Section>

              <Section id="protect">
                <ul className="list-disc space-y-2 pl-6">
                  <li>Everything travels over an encrypted connection. Our database and files are encrypted at rest by the provider.</li>
                  <li>The database cannot be reached from a browser. Only our server can read it.</li>
                  <li>Recordings and photographs are private. A link to one works for 15 minutes and is given only to the family it belongs to.</li>
                  <li>Sign-in sessions and invitation links are random secrets. We store only a hash of each, never the secret itself.</li>
                  <li>Cookies cannot be read by scripts on the page.</li>
                  <li>There are no passwords, so none can be stolen.</li>
                  <li>The keys for our providers are kept on the server and are never sent to a browser.</li>
                </ul>
                <p>
                  No system is perfectly secure. If a breach affects your personal data, we will tell the affected families without delay: what happened, what it may mean, what we have done, and what you can do.
                </p>
              </Section>

              <Section id="children">
                <p>
                  Maa Calling is for adults. A family member or organiser must be 18 or older. We do not knowingly collect personal data from anyone under 18. If you believe a child has used the service, tell us and we will delete what was collected.
                </p>
              </Section>

              <Section id="elders">
                <p>
                  An elder never signs in. A family member gives her a link of her own. Her page tells her, in her own language, that pressing the dial sends her words to her children in her own voice.
                </p>
                <p>
                  The family member who sets a family up is responsible for making sure she understands this and agrees to it before she uses it. An elder, or anyone acting for her, can ask us to delete her messages at any time.
                </p>
              </Section>

              <Section id="rights">
                <p>You can:</p>
                <ul className="list-disc space-y-2 pl-6">
                  <li><strong className="text-ink">See</strong> what we hold about you, and get a copy.</li>
                  <li><strong className="text-ink">Correct</strong> or update it.</li>
                  <li><strong className="text-ink">Delete</strong> it. The person who set a family up can delete the whole family on the People page, under &quot;Delete this family&quot;. For anything smaller, or if you are not that person, ask us and we do it by hand.</li>
                  <li><strong className="text-ink">Withdraw your agreement</strong> at any time: stop using the service and ask us to delete your data. This does not undo what was done before.</li>
                  <li><strong className="text-ink">Remove our link to your Google account</strong> at myaccount.google.com/connections.</li>
                  <li><strong className="text-ink">Name another person</strong> to use these rights for you if you die or become unable to.</li>
                  <li><strong className="text-ink">Complain</strong> to us (section 16) and, once it is hearing complaints, to the Data Protection Board of India.</li>
                </ul>
                <p>
                  To use any of these, write to us at the address in section 16. We may ask a question to confirm that you are who you say. We answer within 30 days.
                </p>
              </Section>

              <Section id="links">
                <p>
                  The Call button opens your phone&apos;s own dialler. The share buttons open WhatsApp with a message for you to send. What you do in those apps is covered by their policies, not this one.
                </p>
              </Section>

              <Section id="cookies">
                <p>
                  We use only what the site needs in order to work. There are no advertising cookies, no analytics, and no tracking of any kind.
                </p>
                <Rows
                  head={["Name", "Purpose", "Lasts"]}
                  rows={[
                    [<Code key="a">mc-session</Code>, "Keeps a family member or an elder's device signed in", "90 days from last use"],
                    [<Code key="b">mc-line</Code>, "Remembers a visitor's own copy of the sample family", "30 days"],
                    [<Code key="c">mc-signin</Code>, "Protects the Google sign-in while it is in progress", "10 minutes"],
                  ]}
                />
                <p>
                  Four small entries are kept in your browser&apos;s session storage and are cleared when you close the tab: whether the opening animation has played, which tab you were on, and your place in the guided tour.
                </p>
              </Section>

              <Section id="changes">
                <p>
                  If we change this policy, we will change the date at the top and list the change here. If a change affects how your data is used in an important way, we will say so at the top of this page before it takes effect.
                </p>
                <Rows
                  head={["Version", "Date", "What changed"]}
                  rows={[
                    ["1.2", UPDATED, "Sections 8 and 12: the person who set a family up can now delete it on the People page, and what visitors leave on the sample family is cleared about 30 days after it was left. Before this, both were done only by hand."],
                    ["1.1", EFFECTIVE, "Sections 5 and 8 now state the two settings in our Sarvam account as read that day: use of content to improve Sarvam's models is switched on, and talks with the voice operator are kept for 24 months."],
                    ["1.0", EFFECTIVE, "First version."],
                  ]}
                />
              </Section>

              <Section id="contact">
                <p>Questions, requests and complaints about privacy go to:</p>
                <div className="rounded-card border border-line bg-card p-6 leading-7">
                  <p className="font-semibold text-ink">{OPERATOR}</p>
                  <p>Maa Calling, India</p>
                  <p className="mt-2">
                    <a href={CONTACT_URL} className="font-semibold text-kumkum-deep underline underline-offset-4" rel="noreferrer">
                      {CONTACT_LABEL}
                    </a>
                  </p>
                </div>
                <p>
                  That page is public. In your first message, say only that you have a privacy request. Do not put names, phone numbers or message text there. We will then arrange to continue in private.
                </p>
                <p>We acknowledge a request within 7 days and resolve it within 30 days.</p>
              </Section>

              <p className="border-t border-line pt-6 text-sm leading-6 text-ink-faint">
                The family shown on the sample pages is made up. <Link href="/" className="underline underline-offset-4">Back to the start</Link>
              </p>
            </article>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
