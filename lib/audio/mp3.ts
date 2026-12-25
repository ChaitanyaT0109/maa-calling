/**
 * How long an MP3 clip runs, read from its frame headers. Used when a
 * spoken clip is made once and kept, so the page can show its length
 * without loading it.
 */
const BITRATES_V1_L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const BITRATES_V2_L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
const SAMPLE_RATES: Record<number, number[]> = {
  3: [44100, 48000, 32000], // MPEG 1
  2: [22050, 24000, 16000], // MPEG 2
  0: [11025, 12000, 8000], // MPEG 2.5
};

export function mp3Seconds(clip: Uint8Array): number {
  let at = 0;
  // Skip an ID3v2 tag, whose size is written in four 7-bit bytes.
  if (clip.length > 10 && clip[0] === 0x49 && clip[1] === 0x44 && clip[2] === 0x33) {
    at = 10 + ((clip[6] & 0x7f) << 21) + ((clip[7] & 0x7f) << 14) + ((clip[8] & 0x7f) << 7) + (clip[9] & 0x7f);
  }
  let seconds = 0;
  while (at + 4 <= clip.length) {
    if (clip[at] !== 0xff || (clip[at + 1] & 0xe0) !== 0xe0) {
      at += 1;
      continue;
    }
    const version = (clip[at + 1] >> 3) & 0x03;
    const layer = (clip[at + 1] >> 1) & 0x03;
    const bitrateIndex = (clip[at + 2] >> 4) & 0x0f;
    const rateIndex = (clip[at + 2] >> 2) & 0x03;
    const padding = (clip[at + 2] >> 1) & 0x01;
    const rates = SAMPLE_RATES[version];
    // Layer III only, which is what speech clips are.
    if (!rates || layer !== 1 || bitrateIndex === 0 || bitrateIndex === 15 || rateIndex === 3) {
      at += 1;
      continue;
    }
    const mpeg1 = version === 3;
    const bitrate = (mpeg1 ? BITRATES_V1_L3 : BITRATES_V2_L3)[bitrateIndex] * 1000;
    const rate = rates[rateIndex];
    const samples = mpeg1 ? 1152 : 576;
    const length = Math.floor(((samples / 8) * bitrate) / rate) + padding;
    if (length < 24) {
      at += 1;
      continue;
    }
    seconds += samples / rate;
    at += length;
  }
  return seconds;
}
