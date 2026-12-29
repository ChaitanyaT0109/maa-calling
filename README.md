# Maa Calling

[![Checks](https://github.com/ChaitanyaT0109/maa-calling/actions/workflows/checks.yml/badge.svg)](https://github.com/ChaitanyaT0109/maa-calling/actions/workflows/checks.yml)

**An AI operator with one job: get you to call your mother.**

"Maa calling" is the screen everyone who lives away from home knows, and sometimes lets ring. This app is for calling her back.

Before STD, Indian families booked a trunk call through an operator and waited to be connected. Maa Calling brings that operator back as an AI. An elder presses one dial, speaks in her own language, and leaves word for the family. The family hears her real voice, sees what to ask her about, and calls her back. The operator's job is to get two people talking, then get off the line.

Built for the Sarvam Year-End Hackathon (25 to 29 Dec 2026), track: **Call Family More**.

**Watch it: [the demo video, under 3 minutes](https://drive.google.com/file/d/1_eHlQfo-bNb0w6Q3YNDhlKPWMKftU0Gy/view)**. Recorded on the live site on 27 Dec: she speaks, the card arrives, he promises a time, calls and replies, a message asking for an OTP is held, a bill is read to her, she talks with the operator, and the family radio plays. The talk with the operator is a real one, shown in part; the scene about memory was recorded separately and joined in. The narrator is Sarvam's own text to speech. The family is made up, and Amma's voice and the caller in the talk are samples.

**Try it: [maa-calling.vercel.app](https://maa-calling.vercel.app)**. The home page plays the whole loop by itself in sixteen seconds. Then press **Try the sample family, 1 minute** ([direct link](https://maa-calling.vercel.app/en/call/amma?tour=1)): a guide at the foot of the real screens walks you through it in four steps. Under it, the home page has five things to try, each a link straight to its real screen: the whole loop, [talk to the operator](https://maa-calling.vercel.app/en/call/amma#operator), [show a paper](https://maa-calling.vercel.app/en/call/amma#paper), [try to ask her for an OTP](https://maa-calling.vercel.app/en/family#try-otp) and [promise a call](https://maa-calling.vercel.app/en/family#promise).

1. You are Amma. Press the dial and say a few words in English or in any of ten Indian languages. No microphone? The guide offers a recorded voice, which goes down the same path.
2. The family page shows what arrived: your voice, your words in their own script, a reading, and what to ask.
3. Send word back. Type it, or say it.
4. Back on her side, press Listen and hear the reply read aloud in her language.

The guide can be closed at any point, and every screen works without it. The page opens in English and works out which language you spoke; the menu at the top puts it in your own. What you record is on a private line that only your browser can see.

## See it

<p>
  <img src="docs/screens/home-laptop.jpg" width="708" alt="The home page on a laptop: the headline An AI operator with one job, get you to call your mother, two buttons, and a phone frame playing the loop in four steps">
</p>
<p>
  <img src="docs/screens/home-try-laptop.jpg" width="708" alt="Lower on the home page: five cards headed Five things to try, for the whole loop, the operator, a paper, asking her for an OTP, and a promise">
</p>
<p>
  <img src="docs/screens/home-sarvam-laptop.jpg" width="708" alt="Lower again: a green band headed Nine Sarvam products, one job each, with a tile for each product and what it does">
</p>
<p>
  <img src="docs/screens/her-dial-phone.jpg" width="232" alt="Her side on a phone: a greeting in Telugu and one large red rotary dial">
  <img src="docs/screens/under-dial-phone.jpg" width="232" alt="Her side, lower down: under the dial, a button in Telugu to show a paper, with two sample papers offered beneath it">
  <img src="docs/screens/today-phone.jpg" width="232" alt="The family's Today tab on a phone: three things to ask her, the third marked remembered, the time she is free, and a red Call Amma button, above a bar of four tabs">
</p>
<p>
  <img src="docs/screens/word-back-phone.jpg" width="232" alt="The word the family sent back, in English and in Telugu, marked as heard by Amma, with the Sarvam models that made it named underneath">
</p>
<p>
  <img src="docs/screens/needs-phone.jpg" width="232" alt="Today on a phone, lower down: a list headed Amma needs, with knee ointment ticked and struck through, marked as taken care of by you, and a Tell Amma button beside it">
  <img src="docs/screens/not-sent-phone.jpg" width="232" alt="The reply sheet after someone wrote a message asking Amma for an OTP: a red card headed Not sent that gives the reason, with a Call Amma button underneath">
</p>
<p>
  <img src="docs/screens/paper-read-phone.jpg" width="232" alt="Her screen after she showed a paper: a small picture of the bill, and in large Telugu letters what it says, with a Listen again button and a line saying it was shown to Karthik">
  <img src="docs/screens/paper-warning-phone.jpg" width="232" alt="Her screen after she showed a threatening notice: Please wait, and a red box telling her not to pay anyone or share any number and to talk to Karthik first">
</p>
<p>
  <img src="docs/screens/today-laptop.jpg" width="708" alt="Today on a laptop: her card on the left, and on the right the week in real calls and the word sent back">
</p>
<p>
  <img src="docs/screens/calls-laptop.jpg" width="708" alt="The Calls tab on a laptop: three real calls and 47 minutes this week, each call listed, and who is due a call">
</p>

Taken on the live site on 25 and 26 Dec; the home page, her dial, Today and Calls were taken again on the night of 26 Dec. The family shown is a sample.

## At a glance

The hackathon marks a project on five questions. This is the short answer to each, and where to check it.

| Question | The short answer | Where to check it |
|---|---|---|
| Does it work? | Yes, end to end on the live link, with no account and no microphone. She speaks, the card arrives in about two seconds, the family answers, she hears it, and the family's page says she has. | The [one-minute guide](https://maa-calling.vercel.app/en/call/amma?tour=1). `npm test` runs 285 tests with no network. The Checks badge above is the same tests, the type check, the lint and the build on every push. |
| Sarvam depth | Nine products, each with one job. Saaras hears her, 105B reads her words into a card, Prism weighs urgency and mood, Mayura puts the reply into her language, Bulbul reads it to her, Dictate tidies a spoken reply, Document AI reads a paper she photographs, a Voice Agent is the operator who talks back, and an open model on Token Factory reads her message when 105B's reading cannot be used. The same 105B reading finds what she says she needs, and Prism also weighs every word sent to her, so nothing that asks her for money or a code is read aloud. | [Sarvam products](#sarvam-products) names the file for each. The call card and the word-back card say which models made them. |
| Usefulness | The resolution is "call home more", and the app counts only that: real calls between two people, never minutes with the AI. She needs no app store, no typing, no sign-in and no English. | [Why](#why), and the Calls tab. |
| Originality | It starts with the elder, where most tools start with the young person, and the AI's whole job is to get off the line. The model is the trunk-call operator: you leave word, and a time is kept. A promise to call is a booking slip, stamped "Line through" only when the real call is counted. | [A promise to call](#a-promise-to-call), the Calls tab, and the 1975 booking slip on the home page. |
| Polish | English by default, five reading languages and ten spoken ones. Laid out for phone, tablet and laptop. Its own drawings and motion. It says plainly what is not built yet. | [Screens](#screens), the table of [what is live and what is not](#how-it-works), and `docs/design-system.md`. |

## Where it stands

Day 5 of 5 (29 Dec). On day 1 the loop was built in both directions, then families of your own, the four tabs and the moment she heard it. On day 2: call promises as booking slips, her real number on the Call button, a link for the family group that lets relatives ask to join, a list of the things she says she needs, a shield on word sent to her, a memory (her card can bring up something she said in an earlier message), Show a paper (she photographs a bill and hears what it says), the operator who talks back, live on her page, and a home page that leads straight to each of these. On day 3: sign-in with Google beside starting on the device, a fix to the card a talk with the operator makes (her lines, then her message put together), and a second demo video that shows all of it. On day 4: a second reader for her message (an open model on Token Factory, asked only when Sarvam 105B's reading cannot be used), a privacy policy written from what the code does, a twice-daily check that keeps the hosted database awake, and a third sweep of every page. On day 5: the two things the privacy policy admitted were missing. The person who set a family up can now delete it, with everything kept for it, and what visitors leave on the sample family is cleared about 30 days after it was left. The setup steps below were also followed from an empty folder, which found and fixed a fault that broke every page of a fresh copy. The first real person tried it too: the author's mother, on her own phone (see "What is next" for what that does and does not show).

The loop works in both directions on the real APIs. An elder presses the dial and speaks in any of ten Indian languages, and about two seconds later a call card drops onto the family page with her own voice, her words in her script, a reading in the family member's language, three things to ask her and the time she asked for. The family member types or speaks a reply, she hears it read aloud in her language, and their page says when she heard it. Marking a call as done raises the count of real calls.

A family of your own is live too: a one-minute set-up, one single-use link for her, and adding more people. Anyone who only wants to look uses a sample family (`lib/fixtures/family.ts`), each visitor on a private line. The operator who talks back is a Sarvam voice agent ([her prompt and settings](prompts/operator-agent.md)), live on her page as a second button, for ten minutes a day in all. She is not on a phone line.

Every claim here was checked by hand or by a script on the day it was written. The dated notes are in [docs/checks.md](docs/checks.md). This README is updated every day.

### What is next, in order

1. **More real people on real phones.** One has tried it so far: the author's mother, on her own phone, on the public sample page. She pressed the dial and spoke in Telugu mixed with English, showed a paper, and listened to a reply. A card reached the author's phone, and she found her way around without help. That is one person on one phone, told from the author's account: he deleted her messages afterwards, so there is no log to point to, and how exactly her words were written down was not measured. Everything else was checked with recorded voices and made-up papers. The next check is a few families for a week, to see whether it makes people call.
2. **Deleting one message, or one person's part.** Since 29 Dec the person who set a family up can delete the whole family on the People page, and what visitors leave on the sample family is cleared about 30 days after it was left. Anything smaller is still done by hand on request, and no deletion reaches the copies Sarvam keeps on its side. The [privacy policy](https://maa-calling.vercel.app/privacy) says both plainly, along with what the Sarvam account is set to as read on 28 Dec: Sarvam may use what is sent to it to improve its models, and it keeps each talk with the operator for 24 months.

## Screens

| Route | For | What is on it |
|---|---|---|
| `/` | New families | The phone rings with "Maa calling", then the idea, with the whole loop playing in a phone frame beside it. Below: five things to try, each a link to its real screen, and the nine Sarvam products with the job each has |
| `/en/family` | The one who should call | Her voice, her words, what to ask her, and one red button |
| `/en/call/amma` | The elder | One rotary dial. It opens in English and can be put in her language. Under the dial: Show a paper, and the operator who talks back |
| `/en/radio` | Everyone | The Sunday bulletin, read aloud in five languages (a sample for now) |
| `/start` | Someone setting their family up | Three steps: sign in, add her, send her link |
| `/privacy` | Anyone | The privacy policy: 16 sections on what is collected, why, who handles it and where, how long it is kept, and how to have it corrected or deleted. Linked from every footer and from the set-up page |
| `/en/family/people` | The family | Everyone in the family, whose link is still unopened, and Add someone. For the one who set the family up, Delete this family is at the bottom |
| `/en/family/calls` | The family | The week's count, who is due a call, and every real call |

The app opens in English. Swap `en` for `hi`, `te`, `ta` or `kn`, or use the language menu in the header. The elder's screen also takes `ml`, `mr`, `bn`, `gu`, `pa` and `od`.

## Languages

One family can use several at once. An elder speaks her own language to the operator; each family member chooses the language they read in. Her words stay on the card exactly as she said them, in her own script, with the reader's language beneath.

- **She can speak** any of ten Indian languages, or English: Hindi, Telugu, Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi and Odia. These are the ones Sarvam's speech to text, translation, text to speech and Voice Agents all cover.
- **Her screen opens in English and does not assume her language.** On the English screen Saaras works out which language she spoke. When she picks her own language from the menu, the screen changes to it and the dial listens in that language.
- **Her screen is written in** all eleven (`lib/i18n/elder.ts`). It has one dial and about a dozen short lines.
- **The family's screens are written in** English, Hindi, Telugu, Tamil and Kannada (`lib/i18n/strings`). English is the master file and its shape is type-checked against the others, so a missing line fails the build.
- **A reply goes back in the language she last spoke.** Mayura puts what the family wrote into it, and Bulbul reads it to her in a voice of that language (`lib/sarvam/voices.ts` has one for each of the eleven).
- **Every language stays in its own script.** A test checks each line of her screen against the Unicode block of its language, and every card is checked the same way before it is saved: a reading in the wrong script is asked for again, then rewritten by Mayura from the English reading.

What has and has not been checked:

| Language | Speech heard correctly (machine-spoken sample) | Screen text read by a native speaker |
|---|---|---|
| Telugu, Hindi | Yes | The author reads both |
| Tamil, Kannada | Yes | Not yet |
| Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia | Yes | Not yet |

The samples were spoken by Bulbul, not by people. One real speaker has used it, in Telugu mixed with English; other accents, other languages and noisy rooms are still untested.

Colour, type, motifs and motion are written down in [docs/design-system.md](docs/design-system.md). Motion has one job: to show two people being connected.

## Why

- 76% of Indian elders say the young are too busy to talk, so many do not call first (HelpAge India, 2025).
- 71% of elders can use a basic phone; far fewer can use a smartphone app (same report).
- Four weeks of plain, caring phone calls cut loneliness by about 16% in a randomised trial of 240 adults (Kahlon et al., JAMA Psychiatry, 2021).
- A nudge works better as a plan than as a wish: if-then plans have a medium to large effect on following through (Gollwitzer and Sheeran, 2006).

Most tools here put an AI on the phone with the elder in place of the family. Maa Calling does the opposite: it uses the AI to make the family call.

## How it works

1. **Leave word with the operator.** The elder presses one dial and talks, in her own language. The dial listens and carries her message. Under it is a second way in: the operator who talks back, a Sarvam voice agent who asks who the word is for and when they should call.
2. **The call card.** The family gets her voice clip, her words in her script, a reading in their own language, three things to ask her about, and the time she is free.
3. **Send word home.** You type a reply in your own words, or speak it and let Dictate take out the "um"s and false starts. It is put into her language by Mayura and read aloud by Bulbul, in a voice of that language. It waits on her screen with one large Listen button, and is marked as heard when it has played.
4. **Sunday family radio.** A 90 second bulletin of the week's family news, performed aloud in each listener's language. The screen is designed and runs on a sample bulletin; writing and speaking a real one from the week's messages is still to come.

What is live today, and what is not:

| Part | State |
|---|---|
| Her dial, in ten Indian languages and English | Live |
| Call card with her voice, her words, a reading, things to ask and a call time | Live |
| Marking a real call as done, and the count going up | Live |
| A typed or spoken reply, heard by her in her language | Live |
| A promise to call, as a booking slip she is told about | Live |
| The Call button ringing her own number | Live in a family of your own, where a number has been given. The sample family dials nothing |
| Relatives asking to join from a link posted in the family group | Live |
| Things she says she needs, found in her words and ticked off by the family | Live |
| Memory: one thing she said in an earlier message, brought up on her next card | Live |
| Show a paper: she photographs a bill or a letter, hears what it says, and her family gets it | Live in Telugu, Hindi, Tamil, Kannada and English |
| Word home that asks her for a code or for money is held back, and the sender told why | Live |
| The operator who talks back | Live in Telugu, Hindi, Tamil, Kannada and English, as a second way in on her page, ten minutes a day in all. Checked with six real talks in Telugu, Hindi and English, three of them on the live site ([how it works](#the-operator-who-talks-back)) |
| A phone number she can ring from any phone | Not yet |
| The Sunday bulletin, heard | Live as a sample: a bulletin for the made-up family plays in five languages, performed by Sarvam's latest text-to-speech model |
| The Sunday bulletin, written from the week's real messages | Not yet |
| A family of your own | Live: a one-minute set-up at `/start`, one single-use link for her, and adding more people. The one who sets it up signs in with Google, or starts on the device with no sign-in at all |

The dashboard counts real calls between people, not minutes spent with the AI.

### From her voice to a call card

`lib/pipeline/processWord.ts` does this for every message, in about two seconds:

1. **Saaras v4** writes down what she said, in the script of the language she spoke.
2. **Sarvam 105B** reads it once and returns JSON in a fixed shape: her message in all five reading languages, three things to ask her about, any time she asked to be called, and what is worth remembering.
3. **Sarvam Prism** gives a probability that the message is urgent and a score for her mood. Steps 2 and 3 run side by side.
4. **Rules in code** accept or drop the call time, decide urgency and build the card. Her own words always stay exactly as Saaras heard them.
5. **Checks on the reading.** If Sarvam 105B's answer cannot be used, a second reader is asked: Gemma 4, an open model on Sarvam's Token Factory, which does not share the first model's bad moment or its outage. Only if that fails too is 105B asked once more. A card read by the second reader says so in its footer. Each reading must be in its own script; one that is not is asked for again and, failing that, rewritten by Mayura.

The family page checks for new word every few seconds. When one arrives, the card drops in like a letter and the postmark is stamped on it.

| Route | What it does |
|---|---|
| `POST /api/words` | Takes a voice clip (up to 30 seconds) and the language spoken, and returns the finished card |
| `GET /api/words` | The newest word, so an open page knows when to refresh |
| `GET /api/words/[id]/audio` | Her voice clip |
| `POST /api/calls` | Records that a real call happened, and how long it was |
| `POST /api/dictate` | Takes a spoken reply (up to 30 seconds) and returns it tidied by Dictate. The clip is not kept |
| `POST /api/replies` | Puts a reply into her language with Mayura and has Bulbul read it aloud. Word that asks her for a code or for money is held back first and answers 422 with the reason |
| `POST /api/needs` | Ticks something she needs as taken care of, or unticks it |
| `POST /api/papers` | Takes a photo of one page, keeps it for her family, and hands it to Document AI to be read |
| `GET /api/papers/[id]` | For her page while the paper is read. When it is, explains it, weighs it and has it spoken, once |
| `GET /api/papers/[id]/image`, `/audio` | The photo, for her family only; and what she was told, as sound |
| `GET /api/operator` | Whether the operator can talk now: ready, resting, or already had her one talk with this visitor |
| `GET /api/operator/line/...` | Where Sarvam's browser SDK asks for a line. Checks who is asking and the day's limit, adds the key on the server, and passes back an address that works once |
| `POST /api/operator/word` | Takes the finished talk and makes the usual card from it |
| `GET /api/replies?to=amma` | The replies she has not heard yet, for her screen |
| `GET /api/replies/[id]/audio` | Bulbul's reading of a reply |
| `POST /api/replies/[id]/heard` | Marks a reply as heard |
| `GET /join/[code]` | Opens an invite link: seats one device as one person, once. Any other code is a shared sample line (see below) |
| `/start` | Set a family up: sign in, say who the operator should listen to, send her link |
| `GET /auth/google`, `/auth/google/callback` | Sign-in for the person who sets a family up |
| `POST /auth/signout` | Signs this browser out |
| `POST /api/family` | Makes the family, seats you as its organiser, adds her and returns her link once |
| `POST /api/invites` | A fresh link for someone in the family; the one before it stops working |
| `POST /api/members` | Adds another elder or another reader to a family (organiser only, 12 people at most) and returns their link once |
| `POST /api/promises` | Promises a call at a time the rules accept, writes the slip, and tells her in her language |
| `GET /api/promises/[id]/calendar` | That promise as a calendar entry with a reminder |
| `PATCH /api/members/[id]` | Changes or clears the number the Call button rings (organiser only) |
| `/ask/[code]` | Where a family's group link leads: a page for asking to join |
| `POST /api/asks`, `GET /api/asks` | Asks to join, and tells the waiting page where its request stands |
| `POST /api/asks/[id]` | The organiser's yes or no to a request |
| `POST /api/name` | Writes a name typed in English letters in her script ("Amma" becomes "అమ్మ") |
| `GET /api/me` | Whether this browser is signed in, for the header |

One thing learned while testing: for a parent's message, a model reading the whole sentence does better than line by line translation. Telugu elders call a child "nanna", which word for word means "father". 105B is told about pet names and keeps "Nanna," as she said it.

## Sarvam products

Nine are used by features on the live site today. Each has one job, and none is there for show.

| Product | Its job here | Code |
|---|---|---|
| Saaras v4 | Writes down what the elder said, in the script of the language she spoke, and works out which language that was on the English dial | `lib/sarvam/stt.ts`, `lib/pipeline/processWord.ts` |
| Sarvam 105B | Turns her message into a call card as structured JSON: readings in five languages, things to ask, the call time, the things she says she needs, and one thing from an earlier message worth asking about | `lib/sarvam/chat.ts`, `lib/pipeline/wordCard.ts` |
| Sarvam Prism | A probability that her message is urgent, and a score for her mood. For word sent to her, a probability that it asks her for money, or for a code or bank details. Rules act on the numbers | `lib/sarvam/decisions.ts`, `lib/rules/urgency.ts`, `lib/pipeline/screen.ts`, `lib/rules/scam.ts` |
| Mayura | Puts the family's reply into her everyday language; rewrites a reading that came back in the wrong script; writes her name in her own script when a family is set up | `lib/sarvam/translate.ts`, `app/api/replies` |
| Dictate | Turns a spoken reply into clean text before it is translated. Her own words never go through it: they stay as Saaras heard them | `lib/sarvam/dictate.ts`, `app/api/dictate` |
| Bulbul | Reads the family's reply aloud to her, in a voice of her language. Performs the Sunday bulletin, with feelings such as "happy" or "whisper" written as directions to the voice | `lib/sarvam/tts.ts`, `lib/pipeline/readAloud.ts`, `lib/sarvam/voices.ts`, `scripts/bulletin.ts` |
| Document AI (Sarvam Vision) | Reads the photo of a paper she shows: a bill, a prescription, a letter, printed or filled in by hand, in her language and English together | `lib/sarvam/docai.ts`, `lib/pipeline/paper.ts`, `lib/rules/paper.ts` |
| Voice Agents | The operator who talks back: an agent built in Indus with five languages and a voice for each (`prompts/operator-agent.md`). Her page talks to her through Sarvam's own browser SDK, kept in `vendor/sarvam-voice-agents-sdk`; the key stays on the server | `app/api/operator/line`, `lib/operator/liveTalk.ts`, `lib/rules/operator.ts`, `app/api/operator/word` |
| Token Factory (Gemma 4) | The second reader. It is asked only when Sarvam 105B's reading of her message cannot be used, with the same instructions and the same checks. It costs about 11 paise a reading against about 3 for 105B, so it is the backup and not the first choice | `lib/sarvam/chat.ts`, `lib/pipeline/processWord.ts` |

Two were left out on purpose. Content Studio dubs a recording at Rs 40 a minute, and what that would do here is already done by Dictate, Mayura and Bulbul for about 19 paise; its other feature is voice cloning, and this project promises an elder that hers will never be cloned. Cowork is not something the app's code calls. Token Factory was first weighed for memory and left out, because memory is done inside the 105B reading; it came in on 28 Dec for the one job above. A product is used only where it does something plain code and the others cannot.

## Rules decide, not the model

The models listen and extract. Code makes every decision that could go wrong.

- **Call times** are checked in code (not in the past, inside waking hours, within a week) and read back to the elder in her language before anything is saved: `lib/rules/callTime.ts`.
- **Urgency** acts on fixed probability thresholds, with a plain keyword check for emergencies underneath in case the model misses one: `lib/rules/urgency.ts`.
- **Safety.** The operator never asks for an OTP, PIN, bank detail or money, says so, and every operator line in testing is checked against that list: `lib/rules/safety.ts`. No voice cloning.
- **Memory** is picked and checked in code: which earlier facts a reading sees, whether the one it chose was really among them, and whether a new fact is in her words at all: `lib/rules/memory.ts` ([how](#what-her-card-remembers)).
- **Word sent to her** meets the same list before anything is translated or spoken. Prism adds a probability where a word list cannot decide, and fixed thresholds act on it: `lib/rules/scam.ts` ([how](#things-she-needs-and-what-she-is-never-read)).

## Things she needs, and what she is never read

**Things she needs.** When she says the rice is finished or the eye drops have run out, the 105B reading that makes her card names those things too, so finding them costs no extra call. They appear on Today under her name, each with a tick box. A tick is kept at once, says who took care of it, and offers "Tell Amma" with a sentence ready to change or send. A tick never moves a row, so the list does not jump under a finger, and a need that was taken care of leaves the page after a week.

**The scam shield.** Word sent home is read aloud to her by a voice she trusts, and that is exactly how phone scams on elders work. So nothing that asks her for a code or for money is ever read to her, whoever in the family wrote it and whoever is holding their phone.

1. Rules run first and cost nothing. Word that names an OTP, a PIN, a password, or a card, account or Aadhaar number is held, and so is a plain "send me money", in English, Telugu, Hindi, Tamil and Kannada. No model is asked, so no wording can talk its way past.
2. Sarvam Prism weighs the rest while Mayura translates, so a kind word waits no longer than before. It answers two questions with a probability each: is she being asked to share a code or bank details, and is she being asked for money. "I have sent you 2000 rupees for the medicines" goes through. "Lend me some until Friday" does not.
3. The translation is checked by the same rules again, in her language.
4. If Prism cannot be reached, word that talks about money is held. With her, the safe mistake is the one to make.

A held word is never kept and never spoken. The sender sees "Not sent", the reason, which part of the check held it, and a button to call her instead.

On 26 Dec, 16 real examples in English, Telugu, Hindi and Bengali were put to Prism, 8 kind and 8 not. All 16 came out right: the kind ones scored 0.07 or lower and the others 0.95 or higher. A Bengali request for money was held though no rule here knows Bengali, and so was "a message with six numbers will come, read them to me", which names no code at all. Sixteen examples are a check, not a guarantee, which is why the rules come first. Code: `lib/rules/scam.ts`, `lib/pipeline/screen.ts`, `tests/scam.test.ts`.

## What her card remembers

Two weeks ago she said her knee was hurting. Today she only says "call me on Sunday". Her card still suggests, as its third thing to ask: "The knee pain from two weeks ago", marked *remembered*.

There is no new model in this and no extra call. Every reading already notes up to three facts about her own life. The recent ones (30 days, five at most, newest first) are listed under her next message, and the same 105B reading may word one of them as a topic. Code decides the rest (`lib/rules/memory.ts`, `lib/pipeline/wordCard.ts`):

- A remembered topic must name a fact the reading was really shown, and a card carries at most one, in third place, so two topics always come from today.
- If today's message is about the same thing ("my knee is fine now"), her newer words win and the old fact is not brought up.
- A fact is noted only if it shares a subject word with the English reading of what she said. One that shares none was made up, and is dropped. Forgetting is the safe mistake.
- A fact the reading was only shown is never noted again, so nothing is remembered for ever.
- Facts are read by line and by person: one family's memory never reaches another's, or another elder's card.

On 26 Dec this was run on real readings, six Telugu messages three times each. All 18 came back usable. "Call me on Sunday" remembered the knee 6 times of 6. "My knee is fine now" and "I went to the temple on Friday" each had a matching earlier fact; the reading still picked it 6 times of 6, and the rule dropped it every time. An earlier run had noted a temple visit she never mentioned; the rule about her own words was written for that, and a test holds it. The first wording of this field broke 7 readings of 12 (it asked for an empty answer, and the translations came back empty as well); the field is now a list that can simply be empty, and every reading language must be filled in. The sample family starts with three such facts, so the one-minute guide shows a remembered topic on its first card.

## Show a paper

A bill in English, a prescription in a doctor's hand, a letter from the bank: papers arrive at her house that she cannot read. Under her dial there is a button that opens the camera. She photographs the page, and a few seconds later she hears what it says, in her language, in two short sentences. Her family gets the photo and the explanation on Today, and the thing to do ("Electricity bill, Rs 840 by 5 January") joins the list of what she needs.

- **Reading.** Sarvam Document AI reads the photo (`lib/sarvam/docai.ts`). It is a job: the page is handed over, asked about every second or two, and comes back as text in reading order. Three made-up sample pages took 2.5 to 4.4 seconds each.
- **Explaining.** One 105B reading says what kind of paper it is, names it, and writes the two sentences in her language and in the five reading languages. It is told to say what the paper says, never what she must do.
- **Long numbers stay on the paper.** A run of nine or more digits (an account, card, Aadhaar, service or phone number) is cut to its last four in everything written, and left out altogether of what is spoken. Dates and rupee amounts are untouched. The photo, which has it all, opens only for her family, on the line it was shown on.
- **A paper that presses her.** A notice that threatens over a payment, a prize, a KYC demand, anything that asks for a code: such a paper is not explained as something to do. She hears, in words written in code and not by a model, "Please do not pay anyone and do not share any number. Talk to Karthik first", and her family's card opens with the warning. Rules decide; Sarvam Prism adds a probability for wording no list knows (`lib/rules/paper.ts`).
- **Limits.** One page at a time, five papers a day on a line, inside the same ledger as every other charge. Her photo is made smaller in her own browser before it is sent.
- **What Sarvam keeps.** Its documentation says Document AI keeps uploaded pages and results for 45 days by default. The family's card says so.

The sample family has two made-up papers, a bill and a threatening notice, behind "No paper at hand?", so the whole path can be seen from a laptop with no camera.

On 26 Dec four made-up pages went through for real on the live site, two from her screen and two by upload: a bilingual bill, a threatening notice, a Telugu invitation, and the bill again as a rough picture (tilted, in perspective, a little blurred, heavily compressed, 29 KB). All were read and explained correctly, the notice got the warning, and no long number reached the explanation ([notes](docs/checks.md)). Not checked: a real phone photo of a real paper, and handwriting.

## The operator who talks back

Under her dial there is a second, smaller way in: a short talk with the operator, a Sarvam voice agent who asks who the word is for and when they should call. The dial stays first, because it is the cheap and simple one.

- **The talk.** She hears the operator in her language, with both sides' words on the screen, a clock and one large End button. It runs two minutes at most. A line says plainly that she is talking to an AI, and that the talk is never counted as a call home.
- **Afterwards.** Her side of the talk goes down the same path as a word left on the dial: the 105B reading, Prism, her needs, what her card remembers. The reading is given the whole talk with each side named, and writes the one message she wants passed on. The family's card shows her own lines word for word, with that one message under them, and is marked "told to the operator".
- **Half-heard lines.** Sarvam sends each side's words while they are still being spoken, so one sentence arrives two or three times, the first words often misheard and then put right. Lines from one side within five seconds, with nothing from the other side between, are treated as one sentence and the last hearing is kept (`mergeTalk` in `lib/rules/operator.ts`).
- **The key stays on the server.** Sarvam's browser SDK asks this site, not Sarvam, for a line. `app/api/operator/line` checks who is asking, adds the key, and passes back a signed address that works once and for a short time. The sound then goes straight between her browser and Sarvam.
- **A hard daily limit.** The person who runs the site sets the minutes she may talk in a day (10 here, which is five talks and at most Rs 35). A talk is written in the ledger at its full two minutes before a line is given out, because this server cannot see a talk end. So the limit can only err on the careful side: five talks a day, and one for each visitor. The day's credit cap and the reserve apply as well (`lib/rules/operator.ts`, `lib/operator/budget.ts`).
- **When she cannot talk** (the minutes are used, the microphone is blocked, Sarvam cannot be reached) the button rests and says so, and the dial carries on as before.
- **Only where she speaks the language.** The button appears in Telugu, Hindi, Tamil, Kannada and English, the five the agent was built for. Her page in the other six shows only the dial.
- **Her voice.** The talk's own microphone is the only one opened. What it hears is also kept, halved to telephone quality, and sent with the card, so the family still gets her voice. If no sound was kept, the card shows no player at all.
- **One thing the site cannot do alone.** The two-minute limit on her page is a courtesy; a browser can be made to ignore it. The limit that holds is the agent's own "Max call length" in Indus, which Sarvam enforces. It is set to the same two minutes on version 2 of the agent, and the site is pinned to that version.

What is checked and what is not, on 26 Dec: every screen was run with a scripted talk at four screen widths, Sarvam's documentation and the SDK's code were read line by line against the build, and then three real talks were made on a development copy, two in Telugu and one in Hindi, with a recorded caller standing in for the microphone ([what they showed](docs/checks.md)). Sarvam accepted the line asked for through this site's route, the operator read the call time back and closed the talk herself in 44 to 72 seconds, and the Hindi talk gave a card with her exact words, "Karthik, call me on Sunday evening at 6 PM. Ask him when he is coming home", the time, her voice and a promise button. A fourth talk on the live site, after the key was set there, ran 83 seconds and gave the card "Karthik, call me on Sunday evening at 6. And ask if my knee pain has gotten a little better", with the time and her voice. A fifth talk, in English on the live site, ran 88 seconds: the operator spoke English throughout, read back "this Sunday at 6:00 PM" and the question about coming home, and the card carried the time, her voice and a promise button. It also showed a fault. A reader in the language she spoke saw only her raw lines, "Yes, that is right. Thank you. No nothing else thank you" and all, because a reading in her own language was always replaced by her words. After a talk the card now keeps both: her lines, and under them the message put together. A sixth talk on the live site the next morning confirmed it. Not checked: a real person on a real phone, a talk that runs into the two-minute limit, and Tamil and Kannada.

## What a family costs

A family would use this every day, so each step is kept cheap. These are averages from this project's own ledger of real calls on 26 Dec. One credit is one rupee, before GST.

| What happens | Sarvam calls | About |
|---|---|---|
| She leaves a word | Saaras, 105B, Prism, and now and then Mayura to repair a script | Rs 0.09 |
| Finding what she needs in that word | None: it is in the same 105B reading | Nothing more |
| Remembering something from an earlier message | None: the same 105B reading, a little longer | Under Rs 0.005 more |
| The family sends word back | Mayura, Bulbul | Rs 0.19 |
| The scam shield on that word | Prism, two questions | Under Rs 0.002. Nothing when a rule holds it |
| A promise to call | Bulbul reads a sentence made by rule | Rs 0.09 |
| She shows a paper | Document AI (Rs 0.50 a page), Bulbul reading it to her (about Rs 0.32), 105B, Prism | About Rs 0.85 |
| Speaking a reply, not typing it | Dictate | Rs 0.06 more |

One word each way, every day, comes to about Rs 9 a month. That is also why the operator who talks back, at Rs 3.50 a minute, is an extra with a daily limit and not the everyday path. The dial is. One two-minute talk costs Rs 7, about as much as three weeks of dial messages both ways.

## Credits are guarded

Every Sarvam call goes through a ledger (`lib/sarvam/ledger.ts`) that estimates the cost first and refuses the call if it would pass the day's cap or take the balance below a reserve floor. Speech is cached, so a line is paid for once. Mock mode runs the whole app on fixtures for free.

On a hosted copy there are many servers and no disk, so the ledger is a table in Supabase and every server checks the same totals (`lib/sarvam/meter.ts`). If the ledger cannot be read, the call is not made. If a charge cannot be written down, that server stops spending.

## Getting around

The family side has four tabs: **Today** (her latest word, the call button, your word back and the moment she heard it), **Family** (everyone, and whose link is still unopened), **Calls** (the count, who is due, every real call) and **Radio**. On a phone they sit in a bar at the foot of the screen; from tablet width up they move into the header. Her side has no tabs: it is one dial.

The sample family is two phones in one browser. A strip at the top, "Whose phone? Karthik's / Amma's", hands you the other one, so one person with one device and no microphone can speak as her, read as the family, answer, and hear the answer as her. A real family never sees that strip: her phone is only her dial, and the family's phones only the family pages.

When the family sends word back, Today shows it as on its way to her screen, and changes by itself to "Amma heard this at 7:41 PM" when she presses Listen.

## A promise to call

A wish to call more does little. A time, said out loud to the person who is waiting, does more. So a promise here is written down the way a trunk call once was, on a booking slip: from, to, when.

- **Making one.** When she says when to call, her card offers that time with one press ("I'll call Sunday at 6"). When she gives none, a small picker offers the next seven days and four times of day. The same rules that check a time she asks for decide which can be pressed: not in the past, not at night, within a week (`lib/rules/callTime.ts`).
- **She is told.** The promise goes to her as word sent back, read aloud in her language, and the slip says when she heard it. In English, Hindi, Telugu, Tamil and Kannada the sentence is built in code, so a model never restates the time; for the other six languages Mayura translates it (`lib/pipeline/promiseWord.ts`).
- **Nobody marks it kept.** Where a slip stands is worked out from the calls the family counts (`lib/rules/slips.ts`). It reads "Booked", then "It is time" from half an hour before. It is stamped "Line through" when a real call to that person is counted from three hours before its time to twelve hours after. Past that with no call it reads "Not connected" and offers to book again. One call keeps one promise.
- **One open slip per person.** A newer promise to the same person replaces one still to come.
- **It can go in your calendar**, with a reminder ten minutes before.

The Calls tab shows every slip and how many promises in a row have been kept.

## Private lines

The live demo is public, and it records voices. So every visitor gets a family line of their own the first time they leave word, kept in a cookie the page cannot read. Nobody sees or hears a stranger's message, a voice clip is handed over only to the line it was left on, and one line can leave only a few words in ten minutes.

To share a sample line between two devices, open `/join/<code>` on both, with any code of your own. A phone can then be "Amma's phone" while a laptop shows the family page.

## A family of your own: sign-in and privacy

A real family holds a mother's voice, so who gets in was decided before any screen was drawn.

- **One person signs in, with Google.** Only `openid profile` is asked for: no email is requested, so none can be stored. What is kept is a one-way hash of Google's id for the account and a first name. The flow uses `state`, a `nonce` and PKCE (`lib/auth/google.ts`). Under it the set-up page offers "Start on this device", with no sign-in at all, so that trying a family of your own asks nothing of anyone; it says plainly that the device then holds the only way in, and that Google is the one to use for a family you mean to keep. Where the Google keys are not set, that is the only door.
- **Everyone else gets a link, and elders never sign in.** Her link opens straight to her dial in her language. It seats one device, once, lasts 7 days, and a newer link cancels it. The secret in it is swapped for a session at once and the browser is sent to a clean address with no referrer. She will tap the same WhatsApp message every day, so a used link still opens her dial on the phone that used it.
- **No password, no OTP, anywhere.** That is the product's own promise to elders, kept for everyone.
- **Secrets are never stored.** A session and an invite are 128 random bits; the database holds only their SHA-256 hash (`lib/auth/tokens.ts`). Cookies are httpOnly, Secure and SameSite=Lax.
- **Her phone can only speak and listen.** It cannot open the family pages, read anyone's words or manage anything, and only her phone can speak for her. Family can read and act. Only the organiser can make links. The rules are one function, `may()` in `lib/auth/who.ts`, with tests.
- **A cookie cannot name a family.** A real family's line starts with `f-` and comes only from a session; a visitor's cookie that tries to use one is ignored.
- **A link for the family group lets nobody in.** It leads to a page where a relative can ask to join, and the one who set the family up answers each request. The device that asked is the device that is let in: it is given a token of its own when it asks, and a yes makes a session under that same token, so no second link has to be sent. A new group link cancels the one before. At most ten requests wait at once.
- **Her number is kept only for the Call button.** It is never sent to her own screen, and only the one who set the family up can change it.
- **Requests that change something** must come from this site's own pages (`sameOrigin` in `lib/auth/session.ts`).
- **A link that cannot be used says why** in plain words (`/link/used`, `expired`, `cancelled`, `unknown`), and reminds whoever opened it that nobody here asks for an OTP, a PIN or money.

Checked on 27 Dec on the hosted copy: the first real sign-in with Google came back to the set-up page, and a family was made 22 seconds later. The request asks Google for a name and nothing else, and carries `state`, a `nonce` and a PKCE challenge. Checked on 25 Dec with three separate browsers on a local copy: her link let her phone in and sent a second phone to "already used"; her phone was refused the family pages, the family's words and every managing route; a stranger and a forged cookie saw nothing; a request from another site was refused. Not yet built: removing a device from a list. Deleting a family was added on 29 Dec: the organiser does it on the People page, after ticking a box that says it cannot be undone.

## Run it

Requires Node 22.

```bash
npm install
cp .env.example .env.local   # mock mode is on by default, so no key is needed
npm test                     # 292 tests, no network: rules, ledger, pipeline, both stores, sign-in, links, tabs, slips, papers, the operator
npm run smoke                # one tiny call to each Sarvam product (free in mock mode)
npm run dev                  # http://localhost:3000
npm run bulletin             # records the Sunday bulletin again (the clips are already in public/radio)
```

To use the real APIs, put your key in `.env.local` as `SARVAM_API_KEY` and set `SARVAM_MOCK=0`. `npm run smoke` then spends well under 2 credits and prints what each product returned and what it cost.

To try the loop: open `/en/call/amma`, press the dial, speak for a few seconds and press it again. Keep `/en/family` open in another window and the card arrives there. In mock mode the same thing happens with a sample message and costs nothing.

Or run it in a container, with nothing installed but Docker:

```bash
docker build -t maa-calling .
docker run -p 3000:3000 maa-calling                         # mock mode, the sample family, no key needed
docker run -p 3000:3000 --env-file .env.local maa-calling   # with your own settings
```

No `.env` file is copied into the image. Checked on 29 Dec: the image was built, and seven pages and one message through the dial answered from the running container.

Words, calls and replies are saved under `.data/` on the machine running the app (set `MAA_DATA_DIR` to move it). That is enough for one machine.

## Host it

A hosted copy keeps its data in Supabase: rows in Postgres, voice clips in a private storage bucket.

1. Create a Supabase project and run [supabase/schema.sql](supabase/schema.sql) once in its SQL Editor. Row Level Security is on for every table and no policies are written, so only the server's secret key can read or write.
2. Set `SUPABASE_URL` and `SUPABASE_SECRET_KEY` next to the Sarvam settings from `.env.example`. With both set, the app uses Supabase; without them it uses local files.
3. Deploy to Vercel. `vercel.json` runs the server in Mumbai, next to the database and Sarvam's APIs.

## Layout

```
app/           the screens, and the routes under app/api
components/    brand marks, voice note, call card, her dial, the home page's drawing, pop-ups and other shared pieces
docs/          the design system, and the dated notes of what was checked
lib/sarvam/    one small client per Sarvam product, all metered by the ledger
lib/pipeline/  from a voice clip to a call card
lib/auth/      sessions, invite tokens, Google sign-in, and who may do what
lib/people/    families, their people, links and signed-in devices, in files or in Supabase
lib/family/    a real family in the shape the screens read; setting one up; where each person stands with their link
lib/nav/       the four tabs, and which one a page belongs to
lib/store/     what the family has: words, calls and replies, in files or in Supabase
lib/supabase/  a small client for Supabase's database and storage
supabase/      the database setup
lib/tour/      the one-minute guide: which step comes next, as plain tested logic
lib/rules/     call time, urgency and safety rules; where a booking slip stands; the scam shield, memory, papers and the operator's limits
lib/operator/  the operator who talks back: her settings, the day's limit, the talk in the browser
lib/paper/     how many papers a line has shown today
lib/i18n/      languages and interface text
lib/domain/    the shapes every screen reads
lib/fixtures/  a made-up family for design and demo
lib/text/      sentence-aware splitting for API character limits
prompts/       every prompt and setting used inside Indus
scripts/       the smoke test, and recording the Sunday bulletin
vendor/        the browser files of Sarvam's voice agents SDK
tests/         unit tests
.github/       the checks that run on every push
```
