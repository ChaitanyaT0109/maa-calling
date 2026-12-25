/**
 * A person of a real family, in the shape the screens already read.
 *
 * The screens were built on the sample family, where every name is written
 * out in five scripts. A real family types a name once, so that one spelling
 * is used everywhere, except that a person's own script is used wherever the
 * page is in their language.
 */
import type { Member } from "../domain/types";
import { speechCode, UI_LANGS, type Localized, type UiLang } from "../i18n/languages";
import type { MemberRecord } from "../people/shared";

function everywhere(text: string): Localized {
  return Object.fromEntries(UI_LANGS.map((lang) => [lang, text])) as Localized;
}

/** The first letter as a reader of that script sees it: "కా" is one letter, not two. */
export function firstLetter(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "?";
  const [first] = new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(trimmed);
  return first.segment.toUpperCase();
}

export function toMember(record: MemberRecord): Member {
  const name = everywhere(record.name);
  if (record.nameNative && (UI_LANGS as readonly string[]).includes(record.lang)) {
    name[record.lang as UiLang] = record.nameNative;
  }
  return {
    id: record.id,
    name,
    initial: firstLetter(record.nameNative ?? record.name),
    role: record.role,
    lang: speechCode(record.lang),
    place: everywhere(record.place ?? ""),
    tone: record.tone,
    kin: record.kin,
    gender: record.gender,
    nativeName: record.nameNative,
    phone: record.phone,
  };
}
