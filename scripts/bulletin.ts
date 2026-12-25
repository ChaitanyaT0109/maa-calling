/**
 * Records the Sunday bulletin: every line, in every language the family page
 * reads in, spoken once and kept as an MP3 under public/radio. The page then
 * plays those clips, so listening costs nothing and keeps working when the
 * speech service is not reachable.
 *
 *   npm run bulletin            record whatever is missing
 *   npm run bulletin -- te      one language only
 *
 * Each line is paid for once: finished clips are cached and skipped.
 */
import fs from "node:fs";
import path from "node:path";

async function main() {
  process.loadEnvFile?.(".env.local");
  const { family } = await import("../lib/fixtures/family");
  const { speak } = await import("../lib/sarvam/tts");
  const { expressiveTtsModel } = await import("../lib/sarvam/config");
  const { RADIO_VOICES } = await import("../lib/sarvam/voices");
  const { speechCode } = await import("../lib/i18n/languages");
  const { mp3Seconds } = await import("../lib/audio/mp3");

  const only = process.argv[2];
  const bulletin = family.bulletin;
  const outDir = path.join(process.cwd(), "public", "radio", bulletin.id);
  fs.mkdirSync(outDir, { recursive: true });
  const performed = Boolean(expressiveTtsModel());
  console.log(performed ? "Performed reading." : "Plain reading (no expressive model set).");

  const langs = (Object.keys(RADIO_VOICES) as (keyof typeof RADIO_VOICES)[]).filter(
    (lang) => !only || lang === only,
  );
  const voice: Record<string, { src: string; seconds: number }[]> = {};

  for (const lang of langs) {
    voice[lang] = [];
    for (const [index, line] of bulletin.lines.entries()) {
      // The feeling is a direction to the voice: it is performed, never read out.
      const text = line.feeling ? `<${line.feeling}>${line.text[lang]}` : line.text[lang];
      const clips = await speak({
        text,
        language: speechCode(lang),
        speaker: RADIO_VOICES[lang],
        expressive: true,
        codec: "mp3",
        note: `bulletin ${bulletin.id} ${lang} ${index + 1}`,
      });
      const audio = Buffer.concat(clips.map((clip) => clip.audio));
      const name = `${lang}-${index + 1}.mp3`;
      fs.writeFileSync(path.join(outDir, name), audio);
      const seconds = Math.round(mp3Seconds(audio) * 10) / 10;
      voice[lang].push({ src: `/radio/${bulletin.id}/${name}`, seconds });
      const warnings = clips.flatMap((clip) => clip.warnings ?? []);
      console.log(
        `${lang} ${index + 1}: ${seconds}s, ${audio.length} bytes${clips[0].cached ? " (cached)" : ""}${warnings.length ? ` warnings: ${warnings.join("; ")}` : ""}`,
      );
    }
  }

  if (!only) {
    const file = path.join(process.cwd(), "lib", "fixtures", "bulletinVoice.ts");
    fs.writeFileSync(
      file,
      `/** Written by scripts/bulletin.ts. One clip per line, per language. */\nimport type { Bulletin } from "../domain/types";\n\nexport const bulletinVoice: NonNullable<Bulletin["voice"]> = ${JSON.stringify(voice, null, 2)};\n`,
    );
    console.log(`Wrote ${path.relative(process.cwd(), file)}`);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
