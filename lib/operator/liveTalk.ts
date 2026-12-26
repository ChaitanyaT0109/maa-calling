/**
 * A real talk with the operator, through Sarvam's own browser SDK
 * (vendor/sarvam-voice-agents-sdk). The SDK is pointed at this site, not at
 * Sarvam: /api/operator/line gives it a signed, single-use address, so the
 * key never reaches the browser. The sound then travels straight between
 * her browser and Sarvam.
 */
import {
  AgentState,
  BrowserAudioInterface,
  ConversationAgent,
  InteractionType,
  RateLimitError,
} from "@/vendor/sarvam-voice-agents-sdk/browser";
import { wavFromPcm16 } from "../audio/pcm";
import { TalkRefused, type Talk, type TalkEvents } from "./talk";

const SAMPLE_RATE = 16000;
const CONNECT_SECONDS = 10;
/** Her side is kept for the card up to this long: a little over the longest talk. */
const KEEP_SECONDS = 130;

/**
 * Sarvam's microphone interface, with one addition: what it hears is also
 * kept, so the card can carry her voice. The microphone is opened once. A
 * second recorder beside it can silence the first on some phones.
 */
class KeptMicrophone extends BrowserAudioInterface {
  readonly heard: Uint8Array[] = [];
  private bytes = 0;

  async start(pass: Parameters<BrowserAudioInterface["start"]>[0]): Promise<void> {
    await super.start(async (audio, frames) => {
      if (this.bytes < KEEP_SECONDS * SAMPLE_RATE * 2) {
        this.heard.push(audio.slice());
        this.bytes += audio.length;
      }
      await pass(audio, frames);
    });
  }
}

export async function startLiveTalk(options: {
  /** The language she starts in, by the name Sarvam's agents use: "Telugu". */
  languageName: string;
  events: TalkEvents;
}): Promise<Talk> {
  let ended = false;
  const end = () => {
    if (ended) return;
    ended = true;
    options.events.onEnd();
  };
  const microphone = new KeptMicrophone(SAMPLE_RATE);
  const agent = new ConversationAgent({
    // No key here. This site's own route adds it, on the server.
    apiKey: "",
    baseUrl: `${window.location.origin}/api/operator/line/`,
    customHeaders: { "x-maa-talk": "1" },
    config: {
      // Which agent it is comes from the server's settings; these three are placeholders.
      org_id: "-",
      workspace_id: "-",
      app_id: "-",
      // Nothing about her goes to Sarvam but the sound of the talk itself.
      user_identifier: `maa-${Math.random().toString(36).slice(2, 12)}`,
      user_identifier_type: "custom",
      interaction_type: InteractionType.CALL,
      input_sample_rate: SAMPLE_RATE,
      output_sample_rate: SAMPLE_RATE,
      initial_language_name: options.languageName as never,
    },
    audioInterface: microphone,
    transcriptCallback: async (message) => {
      const text = String(message.content ?? "").trim();
      if (text !== "") options.events.onLine(String(message.role) === "user" ? "you" : "operator", text);
    },
    stateCallback: (state) => {
      if (state === AgentState.SPEAKING) options.events.onState("speaking");
      else if (state === AgentState.LISTENING) options.events.onState("listening");
      else if (state === AgentState.ERROR) end();
    },
    endCallback: async () => end(),
  });

  try {
    await agent.start();
    if (!(await agent.waitForConnect(CONNECT_SECONDS))) throw new Error("no connection");
  } catch (error) {
    // The SDK reports every stop as an end. This one is a talk that never began.
    ended = true;
    await agent.stop().catch(() => {});
    if (error instanceof RateLimitError) {
      throw new TalkRefused(/had_one/.test(error.message) ? "had_one" : "resting");
    }
    const name = error instanceof Error ? error.name : "";
    throw new TalkRefused(name === "NotAllowedError" || name === "NotFoundError" ? "mic" : "unreachable");
  }
  // The SDK says nothing when the line simply closes (her network drops, or
  // Sarvam ends the talk at the agent's own limit), so that is watched for here.
  void agent.waitForDisconnect().then(end, end);
  return {
    ref: agent.reference_id,
    async stop() {
      ended = true;
      await agent.stop().catch(() => {});
    },
    voice() {
      if (microphone.heard.length === 0) return null;
      const wav = wavFromPcm16(microphone.heard, SAMPLE_RATE);
      return new Blob([wav.buffer as ArrayBuffer], { type: "audio/wav" });
    },
  };
}
