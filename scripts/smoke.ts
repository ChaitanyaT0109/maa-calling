/**
 * Smallest possible live check of each Sarvam product, a few credits in total.
 *
 *   npm run smoke            run every step
 *   npm run smoke -- tts     run one step: chat, decisions, translate, tts, stt, bulletin
 *
 * Each step prints what came back and what the ledger thinks it cost.
 * Audio is written to .cache/smoke so you can listen to it.
 */
import fs from "node:fs";
import path from "node:path";

try {
  process.loadEnvFile(".env.local");
} catch {
  console.log("No .env.local found; relying on the shell environment.");
}

async function main() {
  const { chatJson } = await import("../lib/sarvam/chat");
  const { decide } = await import("../lib/sarvam/decisions");
  const { translate } = await import("../lib/sarvam/translate");
  const { speak } = await import("../lib/sarvam/tts");
  const { transcribe } = await import("../lib/sarvam/stt");
  const { defaultMeter } = await import("../lib/sarvam/meter");
  const { expressiveTtsModel, isMock } = await import("../lib/sarvam/config");
  const { setChatFixture } = await import("../lib/sarvam/mock");
  const { wavSeconds } = await import("../lib/audio/wav");

  if (isMock()) {
    setChatFixture("smoke_message", {
      summary_english:
        "She wants a call on Sunday at six in the evening and asks how the exams went.",
      ask_her_about: [
        "How she has been keeping",
        "What she cooked this week",
        "News from the neighbours",
      ],
    });
  }

  const only = process.argv[2];
  const outDir = path.join(process.cwd(), ".cache", "smoke");
  fs.mkdirSync(outDir, { recursive: true });

  const message =
    "నాన్నా, ఆదివారం సాయంత్రం ఆరు గంటలకు ఫోన్ చెయ్యి. నీ పరీక్షలు ఎలా జరిగాయో చెప్పు.";

  const steps: Record<string, () => Promise<void>> = {
    async chat() {
      const result = await chatJson<{
        summary_english: string;
        ask_her_about: string[];
      }>({
        system:
          "You read a short voice message a mother left for her son in Telugu. Reply with JSON only.",
        user: `Message: ${message}\nGive a one-sentence English summary and three short things he could ask her about when he calls.`,
        schemaName: "smoke_message",
        schema: {
          type: "object",
          properties: {
            summary_english: { type: "string" },
            ask_her_about: {
              type: "array",
              items: { type: "string" },
              minItems: 3,
              maxItems: 3,
            },
          },
          required: ["summary_english", "ask_her_about"],
          additionalProperties: false,
        },
        maxTokens: 1500,
      });
      console.log(result);
    },

    async decisions() {
      const answers = await decide(
        message,
        {
          urgent: {
            type: "noul",
            instructions:
              "Does this message from an elderly parent need the family to act right now, such as a health problem, a fall, or distress?",
          },
          mood: {
            type: "score",
            instructions: "How does the speaker seem to be feeling?",
            criteria: ["very low", "low", "neutral", "good", "very good"],
          },
        },
        "smoke",
      );
      console.log(JSON.stringify(answers, null, 2));
    },

    async translate() {
      const english = await translate({
        text: message,
        from: "te-IN",
        to: "en-IN",
      });
      console.log("Telugu to English:", english);
      const telugu = await translate({
        text: "Amma, my exams went well. I will call you on Sunday evening.",
        from: "en-IN",
        to: "te-IN",
      });
      console.log("English to Telugu:", telugu);
    },

    async tts() {
      const speaker = process.env.SMOKE_SPEAKER ?? "kavitha_te_narration";
      const clips = await speak({ text: message, language: "te-IN", speaker });
      const file = path.join(outDir, "plain.wav");
      fs.writeFileSync(file, clips[0].audio);
      console.log(
        `Plain speech: ${wavSeconds(clips[0].audio).toFixed(1)}s, saved to ${file}`,
      );
    },

    async stt() {
      const file = path.join(outDir, "plain.wav");
      if (!fs.existsSync(file)) {
        console.log("Run the tts step first; this step transcribes its audio.");
        return;
      }
      const audio = fs.readFileSync(file);
      const result = await transcribe({
        file: new File([new Uint8Array(audio)], "plain.wav", {
          type: "audio/wav",
        }),
        seconds: Math.ceil(wavSeconds(audio)),
        language: "te-IN",
        mode: "codemix",
      });
      console.log("Said:  ", message);
      console.log("Heard: ", result.transcript);
    },

    async bulletin() {
      if (!isMock() && !expressiveTtsModel()) {
        console.log(
          "SARVAM_TTS_MODEL is not set; skipping the expressive voice check.",
        );
        return;
      }
      const speaker =
        process.env.SMOKE_BULLETIN_SPEAKER ?? "kavitha_te_narration";
      const clips = await speak({
        text: "<happy>శుభవార్త! కార్తీక్ పరీక్షలు బాగా రాశాడు. [LAUGH] అమ్మ చాలా సంతోషంగా ఉంది.",
        language: "te-IN",
        speaker,
        expressive: true,
      });
      const file = path.join(outDir, "bulletin.wav");
      fs.writeFileSync(file, clips[0].audio);
      console.log(
        `Performed speech: ${wavSeconds(clips[0].audio).toFixed(1)}s, saved to ${file}`,
      );
      if (clips[0].warnings?.length) console.log("Warnings:", clips[0].warnings);
    },
  };

  const names = only ? [only] : Object.keys(steps);
  for (const name of names) {
    const step = steps[name];
    if (!step) {
      console.log(
        `Unknown step "${name}". Steps: ${Object.keys(steps).join(", ")}`,
      );
      process.exitCode = 1;
      return;
    }
    console.log(`\n== ${name} ==`);
    const before = isMock() ? 0 : (await defaultMeter().summary()).spentTotal;
    try {
      await step();
    } catch (error) {
      console.log(
        `FAILED: ${error instanceof Error ? error.message : String(error)}`,
      );
      process.exitCode = 1;
    }
    if (!isMock()) {
      const cost = (await defaultMeter().summary()).spentTotal - before;
      console.log(`cost: about ${cost.toFixed(3)} credits`);
    }
  }

  if (isMock()) {
    console.log("\nMock mode: no credits spent.");
  } else {
    console.log("\nLedger:", await defaultMeter().summary());
  }
}

main();
