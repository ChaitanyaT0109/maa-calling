/**
 * The one-minute guide.
 *
 * Seeing this app work means doing four things on two screens: speak as the
 * elder, find her card on the family page, answer it, and hear the answer as
 * the elder. Nothing on the screens says so, and a visitor who stops after
 * the first has seen a third of it. The guide is a thin bar that says what to
 * do next, on the real screens, at the moment it is needed.
 *
 * Four steps, because guides longer than that are mostly abandoned. This
 * file is the logic only; components/tour/TourGuide.tsx draws it.
 */

/** Where the visitor is. "-done" means the step's own action has happened. */
export type TourState = "1" | "1-done" | "2" | "3" | "3-done" | "4" | "4-done";

/** Things the app's own screens report, plus the guide's Next button. */
export type TourEvent = "word-sent" | "next" | "reply-sent" | "reply-heard";

export type TourPage = "elder" | "family";

export const TOUR_STEPS = 4;
/** Kept for the browser tab only: closing the tab ends the guide. */
export const TOUR_KEY = "mc-tour";
/** Where step 1 happened, so step 4 returns to the same screen and language. */
export const TOUR_ELDER_PATH_KEY = "mc-tour-elder";
/** The window event the screens use to say what just happened. */
export const TOUR_EVENT = "maa:tour";

const STATES: readonly TourState[] = ["1", "1-done", "2", "3", "3-done", "4", "4-done"];

export function isTourState(value: unknown): value is TourState {
  return typeof value === "string" && (STATES as readonly string[]).includes(value);
}

export function stepNumber(state: TourState): number {
  return Number(state[0]);
}

/** The screen a step happens on. */
export function tourPage(state: TourState): TourPage {
  return state === "2" || state === "3" || state === "3-done" ? "family" : "elder";
}

/** The state after something happens. An event that does not belong here changes nothing. */
export function advance(state: TourState, event: TourEvent): TourState {
  switch (state) {
    case "1":
      return event === "word-sent" ? "1-done" : state;
    case "1-done":
      return event === "next" ? "2" : state;
    case "2":
      // Someone who answers her without pressing Next has still done step 3.
      return event === "next" ? "3" : event === "reply-sent" ? "3-done" : state;
    case "3":
      return event === "reply-sent" ? "3-done" : state;
    case "3-done":
      return event === "next" ? "4" : state;
    case "4":
      return event === "reply-heard" ? "4-done" : state;
    case "4-done":
      return state;
  }
}

export interface TourLine {
  /** What to do now, in one or two short sentences. */
  text: string;
  /** The bar's button, when the next move is the guide's own. */
  action?: "next" | "finish";
  actionLabel?: string;
  /** Step 1 also offers a recorded voice, for anyone without a microphone. */
  offersSample?: boolean;
}

/** What the bar says at each point. The guide is in English, like the home page that starts it. */
export function tourLine(state: TourState, elderName: string): TourLine {
  switch (state) {
    case "1":
      return {
        text: `You are ${elderName} now. Press the dial, say a few words in any language, then press it again.`,
        offersSample: true,
      };
    case "1-done":
      return {
        text: "Her word is on its way to her family.",
        action: "next",
        actionLabel: "See the card",
      };
    case "2":
      return {
        text: "This is what her family gets: her voice, her words in her own script, and what to ask her.",
        action: "next",
        actionLabel: "Next",
      };
    case "3":
      return {
        text: "Now answer her. Press Send word back on her card, then type or speak a reply.",
      };
    case "3-done":
      return {
        text: "Your reply is on its way to her, in her language.",
        action: "next",
        actionLabel: `Hear it as ${elderName}`,
      };
    case "4":
      return {
        text: "Your reply has reached her screen. Press Listen to hear it read aloud.",
      };
    case "4-done":
      return {
        text: "That is the whole loop: she spoke, you answered, she heard you. The only number this app counts is real calls between the two of you.",
        action: "finish",
        actionLabel: "Finish",
      };
  }
}

/** A recorded voice for step 1, by the language of the screen. Each was spoken by Bulbul. */
export const SAMPLE_VOICES: Record<"te" | "hi", { src: string; seconds: number }> = {
  te: { src: "/samples/amma-te.mp3", seconds: 6.6 },
  hi: { src: "/samples/amma-hi.mp3", seconds: 5.1 },
};

/** Hindi on the Hindi screen; otherwise Telugu, which is what the sample family speaks. */
export function sampleVoiceFor(lang: string): { src: string; seconds: number } {
  return lang === "hi" ? SAMPLE_VOICES.hi : SAMPLE_VOICES.te;
}
