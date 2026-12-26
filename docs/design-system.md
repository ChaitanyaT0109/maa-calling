# Maa Calling design system

One rule sits above everything here: the screen should feel like a letter from home, not like software. Every choice below serves that.

## What we studied

| Reference | What we took from it |
|---|---|
| Storyworth | A dark, textured colour field with a warm serif headline and a pill button |
| Famileo | Framing family news as a newspaper that arrives, not a feed you check |
| StoryCorps | Audio as a plain bar with one play button; the voice is the content |
| Khyaal (Indian seniors) | Cream, brown, marigold and green; very large numerals |
| Indian telephony and post | The rotary dial, the trunk call booking slip, the postmark |

## Colour

The palette is an Indian doorway: cream paper, a mango-leaf toranam, marigolds, and kumkum.

| Token | Hex | Used for |
|---|---|---|
| `paper` | `#F7EFDC` | Page background |
| `paper-deep` | `#EFE3C8` | Bands and inset panels |
| `card` | `#FFFDF8` | Cards and pop-ups, clearly lighter than the page |
| `line` | `#E0D2B2` | Borders and rules |
| `ink` | `#2A211B` | Headings and body text |
| `ink-soft` | `#5A4F41` | Secondary text |
| `ink-faint` | `#6B604C` | Captions (5.4:1 on paper) |
| `leaf` | `#1E4B3A` | Dark fields, the radio, "the line is open" |
| `leaf-soft` / `leaf-tint` | `#2E6A52` / `#DCEBDC` | Success and "close" states |
| `marigold` | `#F2A31B` | Highlights, numerals on green, focus ring |
| `marigold-deep` / `marigold-tint` | `#8A4F00` / `#FCE9BE` | Small labels on cream; soft highlight |
| `kumkum` | `#BF3520` | **Calling.** The one action that matters |
| `kumkum-deep` / `kumkum-tint` | `#9E2A18` / `#F9DDD3` | Hover on the call button |

Rules:
- Kumkum red is the call button, the cord before it connects, and the brand mark. Nothing else you can press is red: play buttons and avatars are green.
- Every screen carries one deep green block (the week card, the radio, the "why" band, the footer, the opening), so the cream has something to sit against.
- Green means connected or done. Marigold means warmth or "due". Red in a status bar means "it has been a while".
- Light theme only. A letter is paper.
- Every text and background pair meets WCAG AA. The tightest are marigold on leaf (4.7:1) and kumkum on paper (4.9:1); cream on leaf is 8.6:1.

## Type

| Role | Face | Why |
|---|---|---|
| Display, quotes, letters | Fraunces | A warm, slightly old serif; reads like print |
| Interface | Figtree | Clean and friendly at small sizes |
| Telugu, display | Noto Serif Telugu | Pairs with Fraunces for her words |
| Hindi, Tamil, Kannada, display | Noto Serif Devanagari, Tamil, Kannada | The same serif voice in each script |
| Indian scripts, interface | Anek Telugu, Devanagari, Tamil, Kannada | From an Indian foundry, built to sit beside Latin |

- Her words are always set in her own script first, large, in the display face. The translation follows in italic, smaller, with a marigold rule down its left side.
- Indian-script text carries its `lang` tag (`te`, `hi`, `ta`, `kn`), which also gives it taller line spacing.
- Section labels are small capitals, widely tracked, in `marigold-deep`.

## Languages

A family has two separate language choices, and they do not have to match.

| Choice | Who makes it | What it changes |
|---|---|---|
| The elder's language | Set once on the elder's profile | What the operator speaks, and the elder's screen |
| The reading language | Each family member, from the menu in the header | The whole interface, and the translation shown under the elder's words |

So Amma can speak Telugu while one grandchild reads her in English and another in Hindi. Her own words always stay on the card in her own script; the reader's language is added beneath, never swapped in.

| | Languages | Why this set |
|---|---|---|
| The operator can speak | Hindi, Telugu, Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia, English | The eleven that Sarvam speech to text, text to speech, Mayura and Voice Agents all cover |
| The interface is written in | English, Hindi, Telugu, Tamil, Kannada | `lib/i18n/strings/`, one file each |

- The language is part of the address: `/hi/family`, `/ta/radio`. Every page is built once per language, so there is no flash of English and a link opens in the language it was shared in.
- An elder's screen is linked in the elder's own language whatever the reader uses.
- English is the master file. Its shape is the type every other language must match, so a missing line fails the build.
- Names are never given case endings by the code. Phrases are worded so "Amma" stays "Amma" in every language.
- Adding a language: one file in `lib/i18n/strings/`, one entry in `lib/i18n/languages.ts`, two fonts in `app/layout.tsx`.

**Still to do.** Tamil and Kannada were written carefully but have not been read by a native speaker; they need one before the demo. In the sample family, translations are hand-written. In the live app they come from Mayura.

## Shape and texture

- Cards: 24px corners, a thin `line` border, a soft brown shadow.
- Buttons: full pills. The call button is 64px tall.
- `grain`: a fine paper grain over large colour fields.
- `muggu`: the dot grid drawn at a Telugu doorstep each morning, used as a quiet background.

## Motifs

| Motif | Meaning | Where |
|---|---|---|
| Incoming call | "Maa calling": the name, and the reason to open the app | The opening |
| Rotary dial | The brand; "press here" | Logo, loader, the elder's one button |
| The cord | Two people being joined | Hero, connecting pop-up, reply pop-up |
| Postmark | Word that has travelled | Top corner of every call card |
| Booking slip | The ceremony of a trunk call | Landing page |
| Transistor radio | Sunday family radio | The bulletin card |
| Initials in her script | A person, without a photograph | Every avatar |

## Motion

Motion has one job: to show two people being connected. If an animation does not say that, or does not explain what just happened, it is left out.

| Moment | What moves | Why |
|---|---|---|
| First visit to the home page | A green screen rings with "Maa calling", the call is answered, the screen lifts and the page rises underneath. About two and a half seconds, once per visit; a tap or any key answers at once | The product in one beat: she called, you picked up |
| Page opens | Content rises 14px and fades in, in order | Arrival |
| Moving between pages | Old page leaves down and fast (160ms), new page arrives up and slower (420ms) | The new page reads as an arrival |
| A link is pressed | A marigold dot pulses beside it until the page is ready | You know the click was heard |
| A page is loading | The rotary dial turns | Being put through |
| Scrolling the landing page | Sections rise as they enter | Pacing |
| Hero | The cord draws itself from Amma to you, then a pulse travels along it | The whole idea in one picture |
| Hero, the walkthrough | A phone frame plays the loop in four scenes over sixteen seconds: she speaks, the card arrives, you reply, she hears it. Each scene has one marigold tap, and the list beside it lights up in step. All CSS, no script | Nobody has to click to understand the product |
| One-minute guide | A dark bar rises at the foot of the real screens, names the one thing to press, and moves on when the screen reports it was done | A first-time visitor always knows the next step |
| A new word arrives | The card drops in from above with a slight tilt and settles; a moment later the postmark is stamped onto it. A green note rises at the bottom: "Amma just left word." | A letter landing on the mat |
| A call is marked as done | The count of real calls and the minutes tick up and swell once; her bar in the family ring fills; a green note says the call was counted | The one number that matters has moved |
| Call Amma | A pop-up rises, the page behind blurs; dots search, the cord draws in red, turns green, "The line is open", then her avatar rings | The operator plugging in the cord |
| After "Ring Amma now" | "The operator has stepped off the line" | The AI leaving is part of the design |
| Send word back | The pop-up shows a pulse carrying your word down the cord, then a green tick | The message is on its way |
| Voice clip | A soft ring breathes on the play button; bars near the playhead dance | A voice is waiting; a voice is speaking |
| Elder presses the dial | It turns 300 degrees and springs back, rings turn green, "I am listening". She presses again, the dial spins while her word is carried, then "Your word is on its way" | A real phone, and proof she was heard |
| Radio playing | The needle moves along the tuning band; the spoken line lights up | Tuning in |
| Setting her up | Her name writes itself in her own script, beside her dial, a moment after it is typed in English letters | You see what she will see |
| Her link is ready | An envelope travels the cord to her avatar, which lights as it lands | The link is on its way to one person |
| Changing tabs on a phone | The marigold marker slides from the tab you left to the one you opened | You moved, and where to |
| She has heard your word | The card turns from marigold to leaf green and its tick draws itself | The loop closed, at this time |
| Nothing has happened yet | A telephone at rest; now and then its receiver stirs | The line is quiet, not broken |
| A promise is made | A slip rises into place and its lines are filled in one after another | It was written down just now |
| A promised call is kept | The stamp "Line through" lands with a thump on a slip that turns leaf green | The real call was counted |
| Family ring | Bars fill; a pulse on anyone overdue | Who needs a call |

Rules:
- Enter slower than exit. Nothing longer than 700ms except the cord drawing in, the opening and the walkthrough loop.
- Pop-ups use the browser's own dialog: focus is trapped, Escape closes, and the backdrop blurs.
- Everything respects "reduce motion": animations collapse to an instant change, the travelling pulse is hidden, the opening does not show, and the walkthrough rests on its second scene.
- A demo that plays by itself goes on the home page; a guide that needs clicks stays at four steps and can always be closed.

## Screens

| Route | Who it is for | The one thing on it |
|---|---|---|
| `/` | Judges and new families | The idea, and the whole loop playing by itself (English) |
| `/[lang]/family` | The one who should call | Her voice, and the red button |
| `/[lang]/call/[elder]` | The elder | One dial |
| `/[lang]/radio` | Everyone | This week's bulletin, in any of the five languages |
| `/start` | Someone setting their family up | One question at a time: who you are, who to listen to, her link |
| `/[lang]/family/people` | The family | People as cards in a grid: one, two or three across |
| `/[lang]/family/calls` | The family | The count and every real call on the left, who is due on the right |
| `/ask/[code]` | A relative with the group link | One short form in their own language, then a page that waits |

The elder's screen is deliberately bare: one action, type at 36px and above, her language only, and the promise that the operator never asks for an OTP, a PIN or money.

## Components

`components/brand` DialMark, Logo, Postmark, Cord
`components/ui` Button, Icons
`components/voice` Waveform, VoiceNote
`components/family` Avatar, CallCard, CallCardActions, FamilyRing, RadioCard
`components/motion` Opening, Modal, ConnectDialog, ReplyDialog, DialLoader, NavLink
`components/elder` OperatorDial
`components/site` SiteHeader, LanguageMenu, SiteFooter
`components/home` Walkthrough
`components/tour` TourGuide (its steps live in `lib/tour/steps.ts`)
`components/start` StartFlow (sign in, add her, her link)
`components/site` TabBar (phone), SidesSwitch (sample family only)
`components/family` WordBack, WeekBlock, PersonLink, AddSomeone, LinkOut
`components/art` QuietPhone, the drawing for a screen where nothing has happened yet
`components/family` also holds BookingSlip, SlipActions, PromiseButton, PhoneEdit, JoinRequests
`components/motion` PromiseDialog, the day and time picker
`components/ask` AskToJoin
`components/site` also holds AccountLink, the corner of the header that knows who you are

Screens read the shapes in `lib/domain/types.ts`. Today those come from `lib/fixtures/family.ts`, a made-up family; the live pipeline will supply the same shapes.

## Words

- Say "word from home", "leave word", "send word". Not "message" or "notification".
- Say "the operator", never "the bot" or "the assistant".
- Count "real calls" and "minutes together". Never count time with the AI.
- Plain punctuation: no long dashes, no arrow characters.

## Screen sizes

It is a website, with nothing to install, laid out for three widths from one code base.

| Width | What changes |
|---|---|
| Phone, under 640 px | One column. The family side's tabs are a bar at the foot of the screen, 60 px tall, above the phone's own home bar. The one-minute guide and short notes sit above it. |
| Tablet, 640 to 1024 px | The tabs move into the header. People are two across. |
| Laptop and larger, over 1024 px | Content is held to 1,152 px. Today and Calls have a side column; people are three across. |

Her dial is one centred column at every width. Every new screen is checked at 375, 768, 1280 and 1920 px for sideways scroll before it is committed.
