/**
 * Her side of a talk with the operator, as a sound clip.
 *
 * The talk's own microphone hands over 16-bit PCM in small pieces. They are
 * kept as they pass, then halved to telephone quality (8 kHz) and wrapped as
 * a WAV file, so two minutes fit well inside what one request may carry.
 */
export const KEPT_RATE = 8000;

/** Averages neighbouring samples to halve the rate, and writes a 16-bit mono WAV. */
export function wavFromPcm16(chunks: Uint8Array[], fromRate: number): Uint8Array {
  const step = Math.max(1, Math.round(fromRate / KEPT_RATE));
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const all = new Uint8Array(total - (total % 2));
  let at = 0;
  for (const chunk of chunks) {
    const take = Math.min(chunk.length, all.length - at);
    all.set(chunk.subarray(0, take), at);
    at += take;
  }
  const samples = new DataView(all.buffer);
  const count = Math.floor(all.length / 2 / step);
  const wav = new Uint8Array(44 + count * 2);
  const view = new DataView(wav.buffer);
  const text = (offset: number, word: string) => [...word].forEach((letter, i) => view.setUint8(offset + i, letter.charCodeAt(0)));
  const rate = Math.round(fromRate / step);
  text(0, "RIFF");
  view.setUint32(4, 36 + count * 2, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, count * 2, true);
  for (let i = 0; i < count; i++) {
    let sum = 0;
    for (let j = 0; j < step; j++) sum += samples.getInt16((i * step + j) * 2, true);
    view.setInt16(44 + i * 2, Math.round(sum / step), true);
  }
  return wav;
}
