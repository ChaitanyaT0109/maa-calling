/**
 * What someone types when they set a family up, checked and tidied.
 * Plain logic, so the rules for what is accepted can be tested.
 */
import { isSpeechLang, isUiLang, type SpeechLang } from "../i18n/languages";

/** How the elder is related to the one setting up, and what that says about verb forms. */
export const KIN = {
  mother: "female",
  father: "male",
  grandmother: "female",
  grandfather: "male",
  aunt: "female",
  uncle: "male",
  other: undefined,
} as const;
export type Kin = keyof typeof KIN;

export const YOU_ARE = { son: "male", daughter: "female", grandson: "male", granddaughter: "female", other: undefined } as const;
export type YouAre = keyof typeof YOU_ARE;

export interface SetupInput {
  you: { name: string; youAre: YouAre; reads: "en" | "hi" | "te" | "ta" | "kn"; place?: string };
  her: { name: string; nameNative?: string; kin: Kin; lang: SpeechLang; place?: string; phone?: string };
}

const clean = (value: unknown, max: number) =>
  String(value ?? "")
    .replace(/[\u0000-\u001f<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

/** An Indian mobile number as +91 and ten digits, or undefined if it is not one. */
export function tidyPhone(value: unknown): string | undefined {
  const digits = String(value ?? "").replace(/[^0-9]/g, "");
  const ten = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits.length === 11 && digits.startsWith("0") ? digits.slice(1) : digits;
  return /^[6-9][0-9]{9}$/.test(ten) ? `+91${ten}` : undefined;
}

/** The tidied input, or the name of the first thing that is wrong with it. */
export function readSetup(body: unknown): { ok: true; input: SetupInput } | { ok: false; problem: string } {
  const data = (body ?? {}) as { you?: Record<string, unknown>; her?: Record<string, unknown> };
  const you = data.you ?? {};
  const her = data.her ?? {};

  const yourName = clean(you.name, 40);
  const herName = clean(her.name, 40);
  if (yourName.length < 1) return { ok: false, problem: "your_name" };
  if (herName.length < 1) return { ok: false, problem: "her_name" };

  const youAre = String(you.youAre ?? "other");
  const kin = String(her.kin ?? "other");
  if (!(youAre in YOU_ARE)) return { ok: false, problem: "you_are" };
  if (!(kin in KIN)) return { ok: false, problem: "kin" };

  const lang = String(her.lang ?? "");
  if (!isSpeechLang(lang)) return { ok: false, problem: "her_language" };
  const reads = String(you.reads ?? "en");
  if (!isUiLang(reads)) return { ok: false, problem: "your_language" };

  const rawPhone = clean(her.phone, 20);
  const phone = tidyPhone(rawPhone);
  if (rawPhone !== "" && !phone) return { ok: false, problem: "phone" };

  return {
    ok: true,
    input: {
      you: { name: yourName, youAre: youAre as YouAre, reads, place: clean(you.place, 40) || undefined },
      her: {
        name: herName,
        nameNative: clean(her.nameNative, 40) || undefined,
        kin: kin as Kin,
        lang,
        place: clean(her.place, 40) || undefined,
        phone,
      },
    },
  };
}
