import type { Strings } from "../index";
import type { Period } from "../../domain/when";

const HELLO: Record<Period, string> = {
  morning: "ಶುಭೋದಯ",
  afternoon: "ಶುಭ ಮಧ್ಯಾಹ್ನ",
  evening: "ಶುಭ ಸಂಜೆ",
  night: "ಶುಭ ಸಂಜೆ",
};

/**
 * Interface text, Kannada.
 * Written carefully but not yet read by a native speaker; see docs/design-system.md.
 * Names are kept in their plain form (no case endings joined to them), so any
 * family's names fit without awkward joins.
 */
export const kn: Strings = {
  nav: {
    family: "ಕುಟುಂಬ ಪುಟ",
    familyShort: "ಕುಟುಂಬ",
    elderPhone: (name) => `${name} ಫೋನ್`,
    radio: "ರೇಡಿಯೋ",
    language: "ಭಾಷೆ",
  },
  languages: {
    en: "ಇಂಗ್ಲಿಷ್",
    hi: "ಹಿಂದಿ",
    te: "ತೆಲುಗು",
    ta: "ತಮಿಳು",
    kn: "ಕನ್ನಡ",
    ml: "ಮಲಯಾಳಂ",
    mr: "ಮರಾಠಿ",
    bn: "ಬಂಗಾಳಿ",
    gu: "ಗುಜರಾತಿ",
    pa: "ಪಂಜಾಬಿ",
    od: "ಒಡಿಯಾ",
  },
  common: {
    you: "ನೀವು",
    from: (when, place) => `${when}, ${place}`,
    close: "ಮುಚ್ಚಿ",
    done: "ಸರಿ",
  },
  family: {
    eyebrow: "ಕುಟುಂಬ ಪುಟ",
    greeting: (name, period) => `${HELLO[period]}, ${name}.`,
    leftWord: (name) => `${name} ನಿಮಗಾಗಿ ಒಂದು ಮಾತು ಹೇಳಿದ್ದಾರೆ.`,
    earlier: "ಮನೆಯಿಂದ ಮೊದಲು ಬಂದ ಮಾತುಗಳು",
    noWordTitle: "ಮನೆಯಿಂದ ಇನ್ನೂ ಮಾತು ಬಂದಿಲ್ಲ.",
    noWordBody: (name) => `${name} ಡಯಲ್ ಒತ್ತಿ ಮಾತಾಡಿದ ಕೂಡಲೇ, ಆ ಮಾತು ಇಲ್ಲಿಗೆ ಬರುತ್ತದೆ.`,
    people: "ಲಿಂಕ್‌ಗಳು ಮತ್ತು ಕುಟುಂಬದವರು",
    sampleNote: "ನೀವು ನೋಡುತ್ತಿರುವುದು ಮಾದರಿ ಕುಟುಂಬ.",
    setUpOwn: "ನಿಮ್ಮ ಕುಟುಂಬವನ್ನು ಸೇರಿಸಿ",
    neverSpoke: "ಇನ್ನೂ ಒಂದು ಕರೆಯೂ ಲೆಕ್ಕದಲ್ಲಿಲ್ಲ",
    heard: "ಕೇಳಿದ್ದೀರಿ",
    weekTitle: "ಈ ವಾರ, ನಮ್ಮವರ ನಡುವೆ",
    realCalls: "ನಿಜವಾದ ಕರೆಗಳು",
    minutesTogether: "ನಿಮಿಷ ಜೊತೆಯಲ್ಲಿ",
    streak: (weeks) => `ಸತತ ${weeks} ವಾರ ಮನೆಗೆ ಕರೆ ಮಾಡಿದ್ದೀರಿ.`,
    notCounted: "ಆಪರೇಟರ್ ಜೊತೆ ಮಾತಾಡಿದ ಸಮಯವನ್ನು ಇಲ್ಲಿ ಎಂದಿಗೂ ಲೆಕ್ಕಿಸುವುದಿಲ್ಲ.",
    ringTitle: "ನಿಮ್ಮ ಕುಟುಂಬ",
    spoke: (days) =>
      days === 0
        ? "ಇಂದು ಮಾತಾಡಿದ್ದೀರಿ"
        : days === 1
          ? "ನಿನ್ನೆ ಮಾತಾಡಿದ್ದೀರಿ"
          : `${days} ದಿನಗಳ ಹಿಂದೆ ಮಾತಾಡಿದ್ದೀರಿ`,
    warmth: {
      close: "ಹತ್ತಿರ",
      due: "ಕರೆ ಮಾಡುವ ಸಮಯ",
      long: "ತುಂಬಾ ದಿನ ಆಯಿತು",
    },
    promisedTitle: "ನೀವು ಮಾತು ಕೊಟ್ಟ ಕರೆಗಳು",
    arrived: (name) => `${name} ಈಗಷ್ಟೇ ಮಾತು ಕಳುಹಿಸಿದ್ದಾರೆ.`,
    callCounted: (name) => `ಲೆಕ್ಕಕ್ಕೆ ಸೇರಿತು. ${name}: ಇನ್ನೊಂದು ನಿಜವಾದ ಕರೆ.`,
  },
  card: {
    eyebrow: "ಮನೆಯಿಂದ ಮಾತು",
    askTitle: "ಕರೆ ಮಾಡಿದಾಗ ಇವನ್ನು ಕೇಳಿ",
    remembered: "ನೆನಪಿಟ್ಟದ್ದು",
    freeAt: "ಬಿಡುವಿನ ಸಮಯ",
    call: (name) => `${name} ಅವರಿಗೆ ಕರೆ ಮಾಡಿ`,
    reply: "ಮಾತು ಕಳುಹಿಸಿ",
    mood: "ಮನಸ್ಥಿತಿ",
    urgent: "ತುರ್ತು",
    urgentHelp:
      "ಕುಟುಂಬ ಈಗಲೇ ಏನಾದರೂ ಮಾಡಬೇಕೇ ಎಂಬುದಕ್ಕೆ Sarvam Prism ಕೊಟ್ಟ ಸಂಭವನೀಯತೆ. 70% ಅಥವಾ ಹೆಚ್ಚಿದ್ದರೆ ನಿಯಮಗಳು ತಕ್ಷಣ ನಿಮಗೆ ತಿಳಿಸುತ್ತವೆ.",
    credit: "Saaras ಕೇಳಿತು, 105B ಓದಿತು",
    play: (name) => `${name} ಮಾತು ಕೇಳಿ`,
    pause: (name) => `${name} ಮಾತು ನಿಲ್ಲಿಸಿ`,
    justIn: "ಈಗಷ್ಟೇ ಬಂದಿದೆ",
    spokenIn: (language) => `ಭಾಷೆ: ${language}`,
  },
  connect: {
    eyebrow: "ನಿಮ್ಮ ಕರೆ ಜೋಡಿಸಲಾಗುತ್ತಿದೆ",
    finding: (name, place) => `${place}: ${name} ಲೈನ್ ಹುಡುಕುತ್ತಿದ್ದೇವೆ`,
    joining: (from, to) => `${from} ಮತ್ತು ${to} ಜೋಡಿಸುತ್ತಿದ್ದೇವೆ`,
    open: "ಲೈನ್ ಸೇರಿದೆ.",
    ringing: (name) => `${name} ಫೋನ್ ರಿಂಗ್ ಆಗುತ್ತಿದೆ`,
    wait: "ಒಂದು ಕ್ಷಣ. ಆಪರೇಟರ್ ನಿಮ್ಮ ಲೈನ್ ಜೋಡಿಸುತ್ತಿದ್ದಾರೆ.",
    ask: "ಇವನ್ನು ಕೇಳಿ",
    ring: (name) => `ಈಗಲೇ ${name} ಅವರಿಗೆ ಕರೆ ಮಾಡಿ`,
    stepped: "ಆಪರೇಟರ್ ಲೈನ್‌ನಿಂದ ಸರಿದಿದ್ದಾರೆ. ಈ ಕರೆ ನಿಮ್ಮಿಬ್ಬರದ್ದು ಮಾತ್ರ.",
    sample:
      "ಮಾದರಿ ಕುಟುಂಬ: ಇಲ್ಲಿಂದ ಯಾವ ಸಂಖ್ಯೆಗೂ ಕರೆ ಹೋಗುವುದಿಲ್ಲ. ನಿಮ್ಮ ಫೋನ್‌ನಿಂದ ಕರೆ ಮಾಡಿ, ಎಷ್ಟು ಹೊತ್ತು ಮಾತಾಡಿದಿರಿ ಎಂದು ಗುರುತಿಸಿ.",
    ownPhone:
      "ನಿಮ್ಮ ಫೋನ್‌ನಿಂದ ಕರೆ ಮಾಡಿ, ಎಷ್ಟು ಹೊತ್ತು ಮಾತಾಡಿದಿರಿ ಎಂದು ಇಲ್ಲಿ ಗುರುತಿಸಿ.",
    markDone: "ಮಾತಾಡಿದೆವು. ಮುಗಿಯಿತು",
    howLong: "ಎಷ್ಟು ಹೊತ್ತು ಮಾತಾಡಿದಿರಿ?",
    minutes: (n) => `${n} ನಿಮಿಷ`,
  },
  reply: {
    eyebrow: "ಮನೆಗೆ ಮಾತು ಕಳುಹಿಸಿ",
    title: (name) => `${name} ಏನು ಕೇಳಬೇಕು?`,
    hint: (language) =>
      `ನೀವು ಮಾತಾಡುವ ಹಾಗೆಯೇ ಬರೆಯಿರಿ. ಆಪರೇಟರ್ ಇದನ್ನು ದಿನನಿತ್ಯದ ${language} ಭಾಷೆಯಲ್ಲಿ ಓದಿ ಹೇಳುತ್ತಾರೆ.`,
    label: (name) => `${name}: ನಿಮ್ಮ ಮಾತು`,
    placeholder: (name) => `${name}, ಪರೀಕ್ಷೆ ಚೆನ್ನಾಗಿ ಆಯಿತು. ಭಾನುವಾರ ಸಂಜೆ ಕರೆ ಮಾಡುತ್ತೇನೆ.`,
    send: "ಮನೆಗೆ ಕಳುಹಿಸಿ",
    carrying: (place) => `ನಿಮ್ಮ ಮಾತು ${place} ಕಡೆಗೆ ಹೋಗುತ್ತಿದೆ`,
    sent: "ನಿಮ್ಮ ಮಾತು ದಾರಿಯಲ್ಲಿದೆ.",
    willHear: (name, language) =>
      `${name} ತಮ್ಮ ಪರದೆಯಲ್ಲಿ ಇದನ್ನು ${language} ಭಾಷೆಯಲ್ಲಿ ಕೇಳುತ್ತಾರೆ.`,
    heardAs: (language) => `${language}: ಆಪರೇಟರ್ ಹೇಳುವ ರೀತಿಯಲ್ಲಿ`,
    failed: "ಮಾತು ತಲುಪಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    speak: "ಮಾತಾಡಿ ಬರೆಯಿರಿ",
    stopSpeaking: "ನಿಲ್ಲಿಸಿ",
    tidying: "ನೀವು ಹೇಳಿದ್ದನ್ನು ಸರಿಪಡಿಸುತ್ತಿದ್ದೇವೆ…",
    dictated: "Sarvam Dictate ಸರಿಪಡಿಸಿದೆ. ಬೇಕಾದರೆ ಬದಲಾಯಿಸಿ.",
    micBlocked: "ಈ ಪುಟಕ್ಕೆ ಮೈಕ್ ಆಫ್ ಆಗಿದೆ.",
    notHeard: "ಏನೂ ಕೇಳಿಸಲಿಲ್ಲ. ಮತ್ತೊಮ್ಮೆ ಪ್ರಯತ್ನಿಸಿ.",
  },
  radio: {
    eyebrow: "ಪ್ರತಿ ಭಾನುವಾರ",
    title: "ಮನೆ ರೇಡಿಯೋ",
    cardEyebrow: "ಭಾನುವಾರದ ಮನೆ ರೇಡಿಯೋ",
    intro:
      "ವಾರದ ಮನೆಯ ಸುದ್ದಿ, ತೊಂಬತ್ತು ಸೆಕೆಂಡುಗಳಲ್ಲಿ. ಎಲ್ಲರೂ ಹೇಳಿದ್ದರಿಂದ ಬರೆದು, ಭಾವದಿಂದ ಓದಿದ್ದು. ಭಾನುವಾರ ಆಪರೇಟರ್ ಇದನ್ನು ಹಿರಿಯರಿಗೆ ಕೇಳಿಸುತ್ತಾರೆ; ಉಳಿದವರು ಇಲ್ಲಿ ಕೇಳಬಹುದು.",
    sampleNote:
      "ಈ ಬುಲೆಟಿನ್ ಈ ಪುಟಗಳಲ್ಲಿರುವ ಕಾಲ್ಪನಿಕ ಕುಟುಂಬಕ್ಕಾಗಿ ಮಾಡಿದ ಮಾದರಿ. ಇದನ್ನು Sarvam ಸಂಸ್ಥೆಯ ಹೊಸ ಟೆಕ್ಸ್ಟ್-ಟು-ಸ್ಪೀಚ್ ಮಾದರಿ ಓದಿದೆ.",
    tagsNote:
      "\"happy\", \"whisper\" ಮುಂತಾದ ಚಿಕ್ಕ ಟ್ಯಾಗ್‌ಗಳು ಧ್ವನಿಗೆ ಸೂಚನೆಗಳು. ಅವನ್ನು ಓದುವುದಿಲ್ಲ, ಅಭಿನಯಿಸುತ್ತಾರೆ.",
    play: "ಬುಲೆಟಿನ್ ಕೇಳಿ",
    pause: "ಬುಲೆಟಿನ್ ನಿಲ್ಲಿಸಿ",
    listenIn: "ಈ ಭಾಷೆಯಲ್ಲಿ ಕೇಳಿ",
  },
  elder: {
    greeting: (name) => `ನಮಸ್ಕಾರ, ${name}`,
    press: "ಆಪರೇಟರ್ ಜೊತೆ ಮಾತಾಡಿ",
    pressHint: "ಒಮ್ಮೆ ಒತ್ತಿ. ನಿಮ್ಮ ಮಾತು ನಿಮ್ಮ ಮಕ್ಕಳಿಗೆ ನಿಮ್ಮ ಧ್ವನಿಯಲ್ಲೇ ತಲುಪುತ್ತದೆ.",
    dialling: "ಜೋಡಿಸುತ್ತಿದ್ದೇನೆ…",
    listening: "ಹೇಳಿ, ಕೇಳುತ್ತಿದ್ದೇನೆ",
    listeningHint: "ಮಾತು ಮುಗಿದ ಮೇಲೆ ಮತ್ತೊಮ್ಮೆ ಒತ್ತಿ.",
    hangUp: "ಕರೆ ಮುಗಿಸಿ",
    safety: "ಆಪರೇಟರ್ ಎಂದಿಗೂ OTP, ಪಿನ್ ನಂಬರ್, ಹಣ ಕೇಳುವುದಿಲ್ಲ.",
    sending: "ನಿಮ್ಮ ಮಾತು ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ…",
    sent: (name) => `ನಿಮ್ಮ ಮಾತು ಹೊರಟಿದೆ. ${name} ಕೇಳುತ್ತಾರೆ.`,
    micBlocked: "ಮೈಕ್ ಆಫ್ ಆಗಿದೆ. ಯಾರಿಗಾದರೂ ಹೇಳಿ ಆನ್ ಮಾಡಿಸಿ.",
    notHeard: "ನಿಮ್ಮ ಮಾತು ಕೇಳಿಸಲಿಲ್ಲ. ಮತ್ತೆ ಒತ್ತಿ ಹೇಳಿ.",
    failed: "ಮಾತು ತಲುಪಲಿಲ್ಲ. ಇನ್ನೊಮ್ಮೆ ಪ್ರಯತ್ನಿಸಿ.",
    replyTitle: "ಮನೆಯವರಿಂದ ಉತ್ತರ ಬಂದಿದೆ",
    replyListen: "ಕೇಳಿ",
    replyHeard: "ನೀವು ಕೇಳಿದ್ದೀರಿ",
  },
};
