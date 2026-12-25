/**
 * The one-minute guide: four steps, in order, each moved only by the thing
 * that really happened on the screen.
 */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  SAMPLE_VOICES,
  TOUR_STEPS,
  advance,
  isTourState,
  sampleVoiceFor,
  stepNumber,
  tourLine,
  tourPage,
  type TourEvent,
  type TourState,
} from "../lib/tour/steps";

const ALL: TourState[] = ["1", "1-done", "2", "3", "3-done", "4", "4-done"];
const EVENTS: TourEvent[] = ["word-sent", "next", "reply-sent", "reply-heard"];

describe("the guide", () => {
  it("walks the whole loop in order", () => {
    const path: [TourEvent, TourState][] = [
      ["word-sent", "1-done"],
      ["next", "2"],
      ["next", "3"],
      ["reply-sent", "3-done"],
      ["next", "4"],
      ["reply-heard", "4-done"],
    ];
    let state: TourState = "1";
    for (const [event, expected] of path) {
      state = advance(state, event);
      expect(state).toBe(expected);
    }
  });

  it("is not moved by things that belong to another step", () => {
    // Hearing a reply cannot finish step 1, and Next cannot skip speaking.
    expect(advance("1", "reply-heard")).toBe("1");
    expect(advance("1", "next")).toBe("1");
    expect(advance("3", "word-sent")).toBe("3");
    expect(advance("4", "reply-sent")).toBe("4");
    for (const event of EVENTS) expect(advance("4-done", event)).toBe("4-done");
  });

  it("never goes backwards, whatever happens", () => {
    for (const state of ALL) {
      for (const event of EVENTS) {
        expect(ALL.indexOf(advance(state, event))).toBeGreaterThanOrEqual(ALL.indexOf(state));
      }
    }
  });

  it("counts a reply sent early as step 3 done", () => {
    expect(advance("2", "reply-sent")).toBe("3-done");
  });

  it("has four steps, two on her screen and two on the family's", () => {
    expect(TOUR_STEPS).toBe(4);
    expect(ALL.map(stepNumber)).toEqual([1, 1, 2, 3, 3, 4, 4]);
    expect(ALL.map(tourPage)).toEqual(["elder", "elder", "family", "family", "family", "elder", "elder"]);
  });

  it("always says what to do, and offers a button only when the guide must move", () => {
    for (const state of ALL) {
      const line = tourLine(state, "Amma");
      expect(line.text.length).toBeGreaterThan(20);
      // A step that waits for the visitor to act on the screen has no button of its own.
      const waits = state === "1" || state === "3" || state === "4";
      expect(line.action === undefined).toBe(waits);
      if (line.action) expect(line.actionLabel).toBeTruthy();
    }
    expect(tourLine("1", "Amma").offersSample).toBe(true);
    expect(tourLine("1", "Amma").text).toContain("You are Amma now");
    expect(tourLine("3-done", "Amma").actionLabel).toBe("Hear it as Amma");
  });

  it("accepts only its own states from the browser", () => {
    for (const state of ALL) expect(isTourState(state)).toBe(true);
    for (const bad of ["0", "5", "2-done", "", null, 3]) expect(isTourState(bad)).toBe(false);
  });

  it("has a recorded voice for anyone without a microphone, and the files exist", () => {
    expect(sampleVoiceFor("hi")).toBe(SAMPLE_VOICES.hi);
    expect(sampleVoiceFor("en")).toBe(SAMPLE_VOICES.te);
    expect(sampleVoiceFor("ml")).toBe(SAMPLE_VOICES.te);
    for (const voice of Object.values(SAMPLE_VOICES)) {
      const file = path.join(process.cwd(), "public", voice.src);
      expect(fs.existsSync(file), voice.src).toBe(true);
      // Short enough for one request, and small enough to load at once.
      expect(voice.seconds).toBeLessThan(28);
      expect(fs.statSync(file).size).toBeLessThan(120_000);
    }
  });
});
