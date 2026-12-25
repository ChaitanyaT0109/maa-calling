import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { mp3Seconds } from "../lib/audio/mp3";
import { family } from "../lib/fixtures/family";

describe("mp3Seconds", () => {
  it("reads the length of a real clip from its frames", () => {
    const clip = fs.readFileSync(path.join(process.cwd(), "public", "samples", "amma-te.mp3"));
    expect(mp3Seconds(clip)).toBeGreaterThan(6.3);
    expect(mp3Seconds(clip)).toBeLessThan(6.9);
  });

  it("gives zero for something that is not audio", () => {
    expect(mp3Seconds(new Uint8Array(64))).toBe(0);
    expect(mp3Seconds(new TextEncoder().encode("not a sound at all"))).toBe(0);
  });
});

describe("the recorded bulletin", () => {
  const { bulletin } = family;

  it("has one clip for every line, in every language the family page reads in", () => {
    for (const lang of ["en", "hi", "te", "ta", "kn"] as const) {
      expect(bulletin.voice?.[lang]?.length, lang).toBe(bulletin.lines.length);
    }
  });

  it("points only at clips that exist, with the length each one really has", () => {
    for (const clips of Object.values(bulletin.voice ?? {})) {
      for (const clip of clips ?? []) {
        const file = path.join(process.cwd(), "public", clip.src);
        expect(fs.existsSync(file), clip.src).toBe(true);
        expect(Math.abs(mp3Seconds(fs.readFileSync(file)) - clip.seconds)).toBeLessThan(0.11);
      }
    }
  });
});
