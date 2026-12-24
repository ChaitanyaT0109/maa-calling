/**
 * Reads the length of a WAV clip from its header.
 * Speech to text is billed by the second, so the ledger needs real durations.
 */
export function wavSeconds(wav: Uint8Array): number {
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  const tag = (offset: number) =>
    String.fromCharCode(
      view.getUint8(offset),
      view.getUint8(offset + 1),
      view.getUint8(offset + 2),
      view.getUint8(offset + 3),
    );

  if (wav.byteLength < 44 || tag(0) !== "RIFF" || tag(8) !== "WAVE") {
    throw new Error("Not a WAV file.");
  }

  let byteRate = 0;
  let offset = 12;
  while (offset + 8 <= wav.byteLength) {
    const id = tag(offset);
    const size = view.getUint32(offset + 4, true);
    if (id === "fmt ") {
      byteRate = view.getUint32(offset + 16, true);
    } else if (id === "data") {
      if (byteRate === 0) throw new Error("WAV has no format chunk before its data.");
      // Streamed files can declare a size larger than what was written.
      const available = wav.byteLength - (offset + 8);
      return Math.min(size, available) / byteRate;
    }
    // Chunks are padded to an even number of bytes.
    offset += 8 + size + (size % 2);
  }
  throw new Error("WAV has no data chunk.");
}
