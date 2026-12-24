/**
 * Splits long text at sentence ends so each piece fits an API character limit.
 * Handles the Latin full stop, question and exclamation marks, the Devanagari
 * danda, and line breaks. A single sentence longer than the limit is cut at
 * the last space before the limit.
 */
const SENTENCE_END = /([.!?।॥]+["')\]]*\s+|\n+)/;

export function splitBySentence(text: string, limit: number): string[] {
  if (limit <= 0) throw new Error("limit must be positive");
  const clean = text.trim();
  if (clean === "") return [];
  if (clean.length <= limit) return [clean];

  const parts = clean.split(SENTENCE_END);
  const sentences: string[] = [];
  for (let i = 0; i < parts.length; i += 2) {
    const sentence = (parts[i] ?? "") + (parts[i + 1] ?? "");
    if (sentence.trim() !== "") sentences.push(sentence);
  }

  const chunks: string[] = [];
  let current = "";
  const flush = () => {
    if (current.trim() !== "") chunks.push(current.trim());
    current = "";
  };

  for (const sentence of sentences) {
    if (sentence.trim().length > limit) {
      flush();
      chunks.push(...hardWrap(sentence.trim(), limit));
      continue;
    }
    if ((current + sentence).trim().length > limit) flush();
    current += sentence;
  }
  flush();
  return chunks;
}

function hardWrap(text: string, limit: number): string[] {
  const out: string[] = [];
  let rest = text;
  while (rest.length > limit) {
    let cut = rest.lastIndexOf(" ", limit);
    if (cut <= 0) cut = limit;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest !== "") out.push(rest);
  return out;
}
