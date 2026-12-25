/**
 * Spoken replies. Dictate is the one Sarvam product whose job here is to
 * change what was said, so these check the limits around it.
 */
import { describe, expect, it } from "vitest";
import { getStrings, UI_LANGS } from "../lib/i18n";
import { DICTATE_MAX_SECONDS, MOCK_DICTATION, REPLY_RULES, dictate } from "../lib/sarvam/dictate";
import { silentWav } from "../lib/sarvam/mock";
import { dictateCost } from "../lib/sarvam/prices";

const clip = () => new File([new Uint8Array(silentWav())], "reply.wav", { type: "audio/wav" });

describe("a spoken reply", () => {
  it("comes back tidied, with what was really heard beside it, in mock mode", async () => {
    const result = await dictate({ file: clip(), seconds: 6, names: ["Amma"] });
    expect(result).toEqual(MOCK_DICTATION);
    // The tidy text has lost the fillers the transcript still has.
    expect(result.transcript).toContain("umm");
    expect(result.text).not.toContain("umm");
    expect(result.tidied).toBe(true);
  });

  it("refuses a clip longer than Dictate takes at once", async () => {
    await expect(dictate({ file: clip(), seconds: DICTATE_MAX_SECONDS + 1 })).rejects.toThrow(/up to 30s/);
  });

  it("costs half a credit a minute", () => {
    expect(dictateCost(60)).toBeCloseTo(0.5);
    expect(dictateCost(12)).toBeCloseTo(0.1);
  });

  it("is told to tidy, never to add or translate", () => {
    expect(REPLY_RULES).toContain("Do not add anything that was not said");
    expect(REPLY_RULES).toContain("Do not translate");
    expect(REPLY_RULES).toContain("Remove fillers");
  });

  it("has every line of the speak button in each reading language", () => {
    for (const lang of UI_LANGS) {
      const t = getStrings(lang).reply;
      for (const line of [t.speak, t.stopSpeaking, t.tidying, t.dictated, t.micBlocked, t.notHeard]) {
        expect(line.trim(), `${lang} is missing a line`).not.toBe("");
      }
      // It says who tidied the text, by name.
      expect(t.dictated).toContain("Sarvam Dictate");
    }
  });
});
