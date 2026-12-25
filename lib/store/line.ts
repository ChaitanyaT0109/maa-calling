/**
 * A line is one family's own space: its words, calls and replies.
 *
 * On the public demo every visitor gets a line of their own the first time
 * they leave word, so nobody sees or hears a stranger's message. Two devices
 * share a line by opening /join/<code> on both, which is how a phone can be
 * "Amma's phone" while a laptop shows the family page.
 */
export const LINE_COOKIE = "mc-line";

/** How long a browser stays on its line. */
export const LINE_SECONDS = 60 * 60 * 24 * 30;

const LINE_SHAPE = /^[a-z0-9][a-z0-9-]{2,31}$/;

export function isLine(value: unknown): value is string {
  return typeof value === "string" && LINE_SHAPE.test(value);
}

/** A fresh line that cannot be guessed. */
export function newLine(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 16);
}
