# Trunk Call design system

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
| `paper` | `#FBF5E6` | Page background |
| `paper-deep` | `#F4EAD2` | Bands and inset panels |
| `card` | `#FFFCF4` | Cards and pop-ups |
| `line` | `#E6DABE` | Borders and rules |
| `ink` | `#2A211B` | Headings and body text |
| `ink-soft` | `#5F5445` | Secondary text |
| `ink-faint` | `#746853` | Captions (5:1 on paper) |
| `leaf` | `#1E4B3A` | Dark fields, the radio, "the line is open" |
| `leaf-soft` / `leaf-tint` | `#2E6A52` / `#DCEBDC` | Success and "close" states |
| `marigold` | `#F2A31B` | Highlights, numerals on green, focus ring |
| `marigold-deep` / `marigold-tint` | `#A35F00` / `#FCE9BE` | Small labels on cream; soft highlight |
| `kumkum` | `#BF3520` | **Calling.** The one action that matters |
| `kumkum-deep` / `kumkum-tint` | `#9E2A18` / `#F9DDD3` | Hover; soft red surfaces |

Rules:
- Kumkum red is reserved for calling and for the play button on a voice. Nothing else is red.
- Green means connected or done. Marigold means warmth or "due". Red in a status bar means "it has been a while".
- Light theme only. A letter is paper.
- Body text meets WCAG AA on its background (white on kumkum is 5.6:1, cream on leaf is 9:1).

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
| Page opens | Content rises 14px and fades in, in order | Arrival |
| Moving between pages | Old page leaves down and fast (160ms), new page arrives up and slower (420ms) | The new page reads as an arrival |
| A link is pressed | A marigold dot pulses beside it until the page is ready | You know the click was heard |
| A page is loading | The rotary dial turns | Being put through |
| Scrolling the landing page | Sections rise as they enter | Pacing |
| Hero | The cord draws itself from Amma to you, then a pulse travels along it | The whole idea in one picture |
| Call Amma | A pop-up rises, the page behind blurs; dots search, the cord draws in red, turns green, "The line is open", then her avatar rings | The operator plugging in the cord |
| After "Ring Amma now" | "Trunk Call has stepped off the line" | The AI leaving is part of the design |
| Send word back | The pop-up shows a pulse carrying your word down the cord, then a green tick | The message is on its way |
| Voice clip | A soft ring breathes on the play button; bars near the playhead dance | A voice is waiting; a voice is speaking |
| Elder presses the dial | It turns 300 degrees and springs back, rings turn green, "I am listening" | A real phone, and proof she was heard |
| Radio playing | The needle moves along the tuning band; the spoken line lights up | Tuning in |
| Family ring | Bars fill; a pulse on anyone overdue | Who needs a call |

Rules:
- Enter slower than exit. Nothing longer than 700ms except the cord drawing in.
- Pop-ups use the browser's own dialog: focus is trapped, Escape closes, and the backdrop blurs.
- Everything respects "reduce motion": animations collapse to an instant change and the travelling pulse is hidden.

## Screens

| Route | Who it is for | The one thing on it |
|---|---|---|
| `/` | Judges and new families | The idea, and a real call card (English) |
| `/[lang]/family` | The one who should call | Her voice, and the red button |
| `/[lang]/call/[elder]` | The elder | One dial |
| `/[lang]/radio` | Everyone | This week's bulletin, in any of the five languages |

The elder's screen is deliberately bare: one action, type at 36px and above, her language only, and the promise that the operator never asks for an OTP, a PIN or money.

## Components

`components/brand` DialMark, Logo, Postmark, Cord
`components/ui` Button, Icons
`components/voice` Waveform, VoiceNote
`components/family` Avatar, CallCard, CallCardActions, FamilyRing, RadioCard
`components/motion` Modal, ConnectDialog, ReplyDialog, DialLoader, NavLink
`components/elder` OperatorDial
`components/site` SiteHeader, LanguageMenu, SiteFooter

Screens read the shapes in `lib/domain/types.ts`. Today those come from `lib/fixtures/family.ts`, a made-up family; the live pipeline will supply the same shapes.

## Words

- Say "word from home", "leave word", "send word". Not "message" or "notification".
- Say "the operator", never "the bot" or "the assistant".
- Count "real calls" and "minutes together". Never count time with the AI.
- Plain punctuation: no long dashes, no arrow characters.
