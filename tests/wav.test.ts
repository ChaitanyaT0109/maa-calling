import { describe, expect, it } from "vitest";
import { wavSeconds } from "../lib/audio/wav";
import { silentWav } from "../lib/sarvam/mock";

describe("wavSeconds", () => {
  it("reads the length from the header", () => {
    // The mock clip is 800 samples at 8 kHz.
    expect(wavSeconds(silentWav())).toBeCloseTo(0.1);
  });

  it("skips extra chunks before the audio", () => {
    const plain = silentWav();
    const extra = Buffer.alloc(8 + 4);
    extra.write("LIST", 0);
    extra.writeUInt32LE(4, 4);
    const withList = Buffer.concat([
      plain.subarray(0, 36),
      extra,
      plain.subarray(36),
    ]);
    expect(wavSeconds(withList)).toBeCloseTo(0.1);
  });

  it("rejects audio that is not WAV", () => {
    expect(() => wavSeconds(Buffer.from("not audio at all, just some text here.........."))).toThrow(
      "Not a WAV file.",
    );
  });
});
