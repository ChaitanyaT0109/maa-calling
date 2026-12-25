# Maa Calling

**The operator is back, and this time she speaks your mother's language.**

"Maa calling" is the screen everyone who lives away from home knows, and sometimes lets ring. This app is for calling her back.

Before STD, Indian families booked a trunk call through an operator and waited to be connected. Maa Calling brings that operator back as an AI. An elder calls one number from any phone, speaks in Telugu or Hindi, and leaves word for the family. The family hears her real voice, sees what to ask her about, and calls her back. The operator's job is to get two people talking, then get off the line.

Built for the Sarvam Year-End Hackathon (25 to 29 Dec 2026), track: **Call Family More**.

> Status: day 1 of 5. The Sarvam clients, the credit ledger, the rules and their tests are in place, and all four screens are designed and running on a made-up family (`lib/fixtures/family.ts`). The live operator and the call pipeline are being wired in this week. This README is updated every day.
>
> Live check, 25 Dec: `npm run smoke` reached Sarvam 105B, Prism, Mayura, Bulbul (both voices) and Saaras in one run, for 0.66 credits. A Telugu sentence spoken by Bulbul came back from Saaras word for word.

## Screens

| Route | For | What is on it |
|---|---|---|
| `/` | New families | The phone rings with "Maa calling", then the idea and a real call card |
| `/en/family` | The one who should call | Her voice, her words, what to ask her, and one red button |
| `/te/call/amma` | The elder | One rotary dial, in her language |
| `/en/radio` | Everyone | The Sunday bulletin |

Swap `en` for `hi`, `te`, `ta` or `kn`, or use the language menu in the header.

## Languages

One family can use several at once. An elder speaks her own language to the operator; each family member chooses the language they read in. Amma's Telugu stays on the card in Telugu, with the reader's language beneath it.

- **The operator can speak** the eleven languages that Sarvam's speech to text, text to speech, Mayura and Voice Agents all cover: Hindi, Telugu, Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia and English.
- **The interface is written in** English, Hindi, Telugu, Tamil and Kannada (`lib/i18n/strings`). English is the master file and its shape is type-checked against the others, so a missing line fails the build.
- Tamil and Kannada have not yet been read by a native speaker.

Colour, type, motifs and motion are written down in [docs/design-system.md](docs/design-system.md). Motion has one job: to show two people being connected.

## Why

- 76% of Indian elders say the young are too busy to talk, so many do not call first (HelpAge India, 2025).
- 71% of elders can use a basic phone; far fewer can use a smartphone app (same report).
- Four weeks of plain, caring phone calls cut loneliness by about 16% in a randomised trial of 240 adults (Kahlon et al., JAMA Psychiatry, 2021).
- A nudge works better as a plan than as a wish: if-then plans have a medium to large effect on following through (Gollwitzer and Sheeran, 2006).

Most tools here put an AI on the phone with the elder in place of the family. Maa Calling does the opposite: it uses the AI to make the family call.

## How it works

1. **Leave word with the operator.** The elder calls and talks. The operator takes the message, asks one warm question, and offers to book a time for the family to call.
2. **The call card.** The family gets her voice clip, a translation, three things to ask her about, and the time she is free.
3. **Send word home.** A reply spoken or typed in English is translated into everyday Telugu or Hindi and read to her on her next call.
4. **Sunday family radio.** A 90 second bulletin of the week's family news, performed aloud in each listener's language.

The dashboard counts real calls between people, not minutes spent with the AI.

## Sarvam products

| Product | What it does here | Code |
|---|---|---|
| Voice Agents | The live operator, on the web and on a phone line | `prompts/operator-agent.md` |
| Saaras v4 | Transcribes code-mixed Telugu and Hindi speech | `lib/sarvam/stt.ts` |
| Sarvam 105B | Turns a call into structured JSON; writes the bulletin | `lib/sarvam/chat.ts` |
| Sarvam Prism | Calibrated probabilities for urgency, recipient and mood | `lib/sarvam/decisions.ts` |
| Mayura | Colloquial translation between Telugu, Hindi and English | `lib/sarvam/translate.ts` |
| Bulbul | Speech for relayed messages and the bulletin | `lib/sarvam/tts.ts` |

## Rules decide, not the model

The models listen and extract. Code makes every decision that could go wrong.

- **Call times** are checked in code (not in the past, inside waking hours, within a week) and read back to the elder in her language before anything is saved: `lib/rules/callTime.ts`.
- **Urgency** acts on fixed probability thresholds, with a plain keyword check for emergencies underneath in case the model misses one: `lib/rules/urgency.ts`.
- **Safety.** The operator never asks for an OTP, PIN, bank detail or money, says so, and every operator line in testing is checked against that list: `lib/rules/safety.ts`. No voice cloning.

## Credits are guarded

Every Sarvam call goes through a ledger (`lib/sarvam/ledger.ts`) that estimates the cost first and refuses the call if it would pass the day's cap or take the balance below a reserve floor. Speech is cached, so a line is paid for once. Mock mode runs the whole app on fixtures for free.

## Run it

Requires Node 22.

```bash
npm install
cp .env.example .env.local   # mock mode is on by default, so no key is needed
npm test                     # rules, ledger and text handling
npm run smoke                # one tiny call to each Sarvam product (free in mock mode)
npm run dev                  # http://localhost:3000
```

To use the real APIs, put your key in `.env.local` as `SARVAM_API_KEY` and set `SARVAM_MOCK=0`. `npm run smoke` then spends well under 2 credits and prints what each product returned and what it cost.

## Layout

```
app/           the four screens
components/    brand marks, voice note, call card, pop-ups and other shared pieces
docs/          the design system
lib/sarvam/    one small client per Sarvam product, all metered by the ledger
lib/rules/     call time, urgency and safety rules
lib/i18n/      languages and interface text
lib/domain/    the shapes every screen reads
lib/fixtures/  a made-up family for design and demo
lib/text/      sentence-aware splitting for API character limits
prompts/       every prompt and setting used inside Indus
scripts/       smoke test
tests/         unit tests
```
