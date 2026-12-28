/**
 * Pay-as-you-go prices from the Indus pricing page, read on 24 Dec 2026.
 * 1 credit = 1 rupee, before GST. The Indus Usage page is the source of truth;
 * these numbers only let the ledger estimate spend before and after each call.
 */
export const PRICES = {
  /** Credits per 1M tokens. */
  chat: { inputPerMillion: 10, outputPerMillion: 25 },
  /** Gemma 4 on Token Factory, from docs.sarvam.ai on 28 Dec 2026. */
  backupChat: { inputPerMillion: 35, outputPerMillion: 90 },
  /** Prism bills input tokens only. */
  decisions: { inputPerMillion: 4 },
  /** Credits per minute of audio, billed per second. */
  stt: { perMinute: 0.49, diarizedPerMinute: 0.59 },
  dictate: { perMinute: 0.5 },
  /** Credits per 1,000 characters. */
  translate: { perThousandChars: 2 },
  tts: { perThousandChars: 2 },
  /** Document AI, per page. Parse reads a page into text. */
  docAi: { parsePerPage: 0.5 },
  /** Voice Agents round each call up to a whole minute. */
  voiceAgent: { perMinute: 3.5, simulatedRun: 2 },
} as const;

export function chatCost(inputTokens: number, outputTokens: number, backup = false): number {
  const price = backup ? PRICES.backupChat : PRICES.chat;
  return (inputTokens * price.inputPerMillion + outputTokens * price.outputPerMillion) / 1_000_000;
}

export function decisionsCost(inputTokens: number): number {
  return (inputTokens * PRICES.decisions.inputPerMillion) / 1_000_000;
}

export function sttCost(seconds: number, diarized = false): number {
  const rate = diarized ? PRICES.stt.diarizedPerMinute : PRICES.stt.perMinute;
  return (seconds / 60) * rate;
}

export function dictateCost(seconds: number): number {
  return (seconds / 60) * PRICES.dictate.perMinute;
}

export function translateCost(chars: number): number {
  return (chars / 1000) * PRICES.translate.perThousandChars;
}

export function ttsCost(chars: number): number {
  return (chars / 1000) * PRICES.tts.perThousandChars;
}

export function voiceAgentCost(seconds: number): number {
  return Math.ceil(seconds / 60) * PRICES.voiceAgent.perMinute;
}

/** Rough token count for an estimate before the call. Indic scripts run denser than English. */
export function roughTokens(text: string): number {
  return Math.ceil(text.length / 2.5);
}
