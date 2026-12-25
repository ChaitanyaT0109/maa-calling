import type { Period } from "../../domain/when";

const HELLO: Record<Period, string> = {
  morning: "Good morning",
  afternoon: "Good afternoon",
  evening: "Good evening",
  night: "Good evening",
};

/**
 * Interface text, English. This file is the master: its shape is the type
 * every other language must match (see lib/i18n/index.ts).
 *
 * Wording is kept free of "he" and "she" so it fits a mother, a father or a
 * grandparent equally.
 */
export const en = {
  nav: {
    family: "Family page",
    familyShort: "Family",
    elderPhone: (name: string) => `${name}'s phone`,
    radio: "Radio",
    language: "Language",
  },
  languages: {
    en: "English",
    hi: "Hindi",
    te: "Telugu",
    ta: "Tamil",
    kn: "Kannada",
    ml: "Malayalam",
    mr: "Marathi",
    bn: "Bengali",
    gu: "Gujarati",
    pa: "Punjabi",
    od: "Odia",
  },
  common: {
    you: "You",
    from: (when: string, place: string) => `${when} from ${place}`,
    close: "Close",
    done: "Done",
  },
  family: {
    eyebrow: "Family page",
    greeting: (name: string, period: Period) => `${HELLO[period]}, ${name}.`,
    leftWord: (name: string) => `${name} has left word for you.`,
    earlier: "Earlier word from home",
    noWordTitle: "No word from home yet.",
    noWordBody: (name: string) => `When ${name} presses the dial and speaks, the word lands here.`,
    people: "Links and people",
    sampleNote: "You are looking at the sample family.",
    setUpOwn: "Set up your own",
    neverSpoke: "No call counted yet",
    heard: "Heard",
    weekTitle: "This week, between people",
    realCalls: "real calls",
    minutesTogether: "minutes together",
    streak: (weeks: number) => `${weeks} weeks in a row with a call home.`,
    notCounted: "Time spent talking to the operator is never counted here.",
    ringTitle: "Your family ring",
    spoke: (days: number) =>
      days === 0
        ? "You spoke today"
        : days === 1
          ? "You spoke yesterday"
          : `You spoke ${days} days ago`,
    warmth: {
      close: "Close",
      due: "Due a call",
      long: "It has been a while",
    },
    promisedTitle: "Calls you have promised",
    arrived: (name: string) => `${name} just left word.`,
    callCounted: (name: string) => `Counted: one more real call with ${name}.`,
  },
  card: {
    eyebrow: "Word from home",
    askTitle: "When you call, ask about",
    remembered: "remembered",
    freeAt: "Free",
    call: (name: string) => `Call ${name}`,
    reply: "Send word back",
    mood: "Mood",
    urgent: "Urgent",
    urgentHelp:
      "Probability from Sarvam Prism that the family should act right now. Rules alert you at 70% and above.",
    credit: "Heard by Saaras, read by 105B",
    play: (name: string) => `Play ${name}'s message`,
    pause: (name: string) => `Pause ${name}'s message`,
    justIn: "Just arrived",
    spokenIn: (language: string) => `Spoken in ${language}`,
  },
  connect: {
    eyebrow: "Connecting your call",
    finding: (name: string, place: string) =>
      `Finding ${name}'s line in ${place}`,
    joining: (from: string, to: string) => `Joining ${from} to ${to}`,
    open: "The line is open.",
    ringing: (name: string) => `Ringing ${name}`,
    wait: "One moment. The operator is plugging you in.",
    ask: "Ask about",
    ring: (name: string) => `Ring ${name} now`,
    stepped:
      "The operator has stepped off the line. This call is just the two of you.",
    sample:
      "Sample family: no number is dialled from here. Make the call on your own phone, then mark how long you talked.",
    ownPhone:
      "Call from your own phone, then mark here how long you talked.",
    markDone: "We spoke. Mark it done",
    howLong: "How long did you talk?",
    minutes: (n: number) => `${n} min`,
  },
  reply: {
    eyebrow: "Send word home",
    title: (name: string) => `What should ${name} hear?`,
    hint: (language: string) =>
      `Write the way you talk. The operator reads it aloud to them in everyday ${language}.`,
    label: (name: string) => `Your message to ${name}`,
    placeholder: (name: string) =>
      `${name}, exams went well. I will call on Sunday evening.`,
    send: "Send home",
    carrying: (place: string) => `Carrying your word to ${place}`,
    sent: "Your word is on its way.",
    willHear: (name: string, language: string) =>
      `${name} will hear it in ${language}, read aloud on their screen.`,
    heardAs: (language: string) => `In ${language}, as the operator will say it`,
    failed: "That did not go through. Please try again.",
    speak: "Speak it",
    stopSpeaking: "Stop",
    tidying: "Tidying what you said…",
    dictated: "Tidied by Sarvam Dictate. Change anything you like.",
    micBlocked: "The microphone is switched off for this page.",
    notHeard: "Nothing was heard. Try once more.",
  },
  radio: {
    eyebrow: "Every Sunday",
    title: "The family radio",
    cardEyebrow: "Sunday family radio",
    intro:
      "The week's family news in ninety seconds, written from what everyone shared and read aloud with feeling. The operator plays it to the elders on Sunday; everyone else can listen here.",
    sampleNote:
      "This bulletin is a sample for the made-up family on these pages, performed by Sarvam's latest text-to-speech model.",
    tagsNote:
      "Small tags such as \"happy\" or \"whisper\" are directions to the voice. They are performed, never read out.",
    play: "Play the bulletin",
    pause: "Pause the bulletin",
    listenIn: "Listen in",
  },
  elder: {
    greeting: (name: string) => `Namaste, ${name}`,
    press: "Talk to the operator",
    pressHint: "Press once. Your words reach your children in your own voice.",
    dialling: "Connecting…",
    listening: "Go ahead, I am listening",
    listeningHint: "Press once more when you have finished.",
    hangUp: "End the call",
    safety: "The operator never asks for an OTP, a PIN or money.",
    sending: "Sending your word…",
    sent: (name: string) => `Your word is on its way. ${name} will hear it.`,
    micBlocked: "The microphone is switched off. Please ask someone to allow it.",
    notHeard: "I could not hear you. Please press and speak again.",
    failed: "That did not go through. Please try once more.",
    replyTitle: "Word from your family",
    replyListen: "Listen",
    replyHeard: "You have heard this",
  },
};
