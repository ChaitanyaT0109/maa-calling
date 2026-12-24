import { describe, expect, it } from "vitest";
import { stripStageDirections } from "../lib/sarvam/tts";
import { splitBySentence } from "../lib/text/split";

describe("splitBySentence", () => {
  it("returns short text unchanged", () => {
    expect(splitBySentence("  Namaste.  ", 100)).toEqual(["Namaste."]);
    expect(splitBySentence("   ", 100)).toEqual([]);
  });

  it("keeps every piece under the limit and loses no words", () => {
    const text =
      "Amma called on Sunday. She asked about the exam! Did you eat? " +
      "The cousins are visiting next week. Call her back in the evening.";
    const chunks = splitBySentence(text, 60);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) expect(chunk.length).toBeLessThanOrEqual(60);
    expect(chunks.join(" ")).toBe(text);
  });

  it("splits Hindi at the danda", () => {
    const text = "अम्मा ने फोन किया। उन्होंने परीक्षा के बारे में पूछा। शाम को फोन करना।";
    const chunks = splitBySentence(text, 40);
    expect(chunks).toEqual([
      "अम्मा ने फोन किया।",
      "उन्होंने परीक्षा के बारे में पूछा।",
      "शाम को फोन करना।",
    ]);
  });

  it("cuts a single over-long sentence at a space", () => {
    const text = "one two three four five six seven eight nine ten";
    const chunks = splitBySentence(text, 15);
    for (const chunk of chunks) expect(chunk.length).toBeLessThanOrEqual(15);
    expect(chunks.join(" ")).toBe(text);
  });
});

describe("stripStageDirections", () => {
  it("removes feelings and sounds so a plain voice does not read them aloud", () => {
    expect(
      stripStageDirections("<happy>You came back! [LAUGH] I knew you would."),
    ).toBe("You came back! I knew you would.");
    expect(stripStageDirections("<sad>Goodbye.</sad> See you soon.")).toBe(
      "Goodbye. See you soon.",
    );
  });

  it("leaves ordinary text alone, including Telugu", () => {
    const text = "నాన్నా, ఆదివారం సాయంత్రం ఫోన్ చెయ్యి.";
    expect(stripStageDirections(text)).toBe(text);
  });
});
