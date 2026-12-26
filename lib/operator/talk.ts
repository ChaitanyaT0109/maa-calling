/**
 * A talk with the operator, as her page sees it. There are two ways to have
 * one: the real one through Sarvam Voice Agents (liveTalk.ts, loaded only
 * when she asks for it), and a scripted one for mock mode, which costs
 * nothing and lets every screen be checked.
 */
export type TalkRole = "operator" | "you";

export interface TalkEvents {
  /** A whole line, as soon as it is known. */
  onLine(role: TalkRole, text: string): void;
  onState(state: "speaking" | "listening"): void;
  /** The talk ended by itself: the operator closed it, or the line dropped. */
  onEnd(): void;
}

export interface Talk {
  /** The talk's reference, which the card made from it is tied to. */
  ref: string;
  stop(): Promise<void>;
  /** Her side of the sound, once the talk has stopped. A scripted talk has none. */
  voice?(): Blob | null;
}

/** Why a talk could not start, in the words her page has a sentence for. */
export class TalkRefused extends Error {
  constructor(public readonly why: "resting" | "had_one" | "mic" | "unreachable") {
    super(why);
    this.name = "TalkRefused";
  }
}

const SCRIPTS: Record<string, [TalkRole, string][]> = {
  te: [
    ["operator", "నమస్కారం అండి! నేను మీ కుటుంబం ఏఐ ఆపరేటర్‌ని. ఎవరికి మాట చెప్పాలి అండి?"],
    ["you", "కార్తీక్‌కి. ఆదివారం సాయంత్రం ఫోన్ చెయ్యమని చెప్పు."],
    ["operator", "ఆదివారం సాయంత్రం అని చెప్తాను. సరేనా అండి?"],
    ["you", "సరే. మోకాలి నొప్పి కొంచెం తగ్గిందని కూడా చెప్పు."],
    ["operator", "తప్పకుండా చెప్తాను. మీ మాట మీ గొంతులోనే మీ వాళ్లకు చేరుతుంది."],
  ],
  hi: [
    ["operator", "नमस्ते जी! मैं आपके परिवार की एआई ऑपरेटर हूँ। किसे संदेश देना है?"],
    ["you", "कार्तिक को। कहना रविवार शाम को फ़ोन करे।"],
    ["operator", "रविवार शाम, बता दूँगी। ठीक है जी?"],
    ["you", "हाँ। और कहना घुटने का दर्द थोड़ा कम है।"],
    ["operator", "ज़रूर बताऊँगी। आपकी बात आपकी आवाज़ में पहुँचेगी।"],
  ],
  en: [
    ["operator", "Namaste! I am your family's AI operator. Who would you like to leave word for?"],
    ["you", "For Karthik. Tell him to call on Sunday evening."],
    ["operator", "Sunday evening, I will tell him. Is that right?"],
    ["you", "Yes. And tell him the knee pain is a little better."],
    ["operator", "I will. Your words will reach your family in your own voice."],
  ],
};

/** A scripted talk: the same events as a real one, on a timer. */
export function startMockTalk(lang: string, events: TalkEvents): Talk {
  const script = SCRIPTS[lang] ?? SCRIPTS.en;
  const timers: number[] = [];
  let over = false;
  script.forEach(([role, text], index) => {
    timers.push(
      window.setTimeout(() => {
        if (over) return;
        events.onState(role === "operator" ? "speaking" : "listening");
        events.onLine(role, text);
      }, 700 + index * 1500),
    );
  });
  timers.push(
    window.setTimeout(() => {
      if (!over) events.onEnd();
    }, 700 + script.length * 1500 + 900),
  );
  return {
    ref: `mock-${Math.random().toString(36).slice(2, 12)}`,
    async stop() {
      over = true;
      timers.forEach((id) => window.clearTimeout(id));
    },
  };
}
