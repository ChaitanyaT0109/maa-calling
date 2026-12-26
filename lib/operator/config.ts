/**
 * Where the operator lives. She is a Sarvam voice agent built in Indus
 * (prompts/operator-agent.md); these four values say which one, and the key
 * that may start a talk with her. All of them stay on the server.
 */
import type { SpeechLang } from "../i18n/languages";
import { isMock } from "../sarvam/config";
import { OPERATOR_RULES, type OperatorRules } from "../rules/operator";

export interface OperatorConfig {
  key: string;
  org: string;
  workspace: string;
  app: string;
  /** A committed version of the agent. Left out, Sarvam uses the latest committed one. */
  version?: string;
}

export const SARVAM_AGENT_BASE = "https://apps.sarvam.ai/api/app-runtime/";

/** The languages the agent was built to speak, by the name Sarvam's agents use for each. */
export const OPERATOR_LANGS: Partial<Record<SpeechLang, string>> = {
  te: "Telugu",
  hi: "Hindi",
  ta: "Tamil",
  kn: "Kannada",
  en: "English",
};

export function operatorConfig(): OperatorConfig | null {
  const key = process.env.SARVAM_AGENT_KEY?.trim();
  const org = process.env.SARVAM_AGENT_ORG?.trim();
  const workspace = process.env.SARVAM_AGENT_WORKSPACE?.trim();
  const app = process.env.SARVAM_AGENT_APP?.trim();
  if (!key || !org || !workspace || !app) return null;
  const version = process.env.SARVAM_AGENT_VERSION?.trim();
  return { key, org, workspace, app, ...(version ? { version } : {}) };
}

/** "live" with the keys set, "mock" in mock mode (a scripted talk, free), otherwise "off". */
export function operatorMode(): "live" | "mock" | "off" {
  if (isMock()) return "mock";
  return operatorConfig() ? "live" : "off";
}

export function operatorRules(): OperatorRules {
  const asked = Number(process.env.OPERATOR_MINUTES_PER_DAY);
  return {
    ...OPERATOR_RULES,
    minutesPerDay: Number.isFinite(asked) && asked >= 0 ? asked : OPERATOR_RULES.minutesPerDay,
  };
}
