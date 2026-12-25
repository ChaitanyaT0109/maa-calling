/**
 * The secrets a browser carries: a session, or an invite link.
 *
 * Each is 128 random bits. The server keeps only a SHA-256 hash of it, so a
 * copy of the database cannot be used to sign in or to join a family.
 */
import { createHash, randomBytes } from "node:crypto";

const TOKEN_SHAPE = /^[A-Za-z0-9_-]{22}$/;

/** A fresh secret, safe to put in a cookie or a link. */
export function newToken(): string {
  return randomBytes(16).toString("base64url");
}

export function isToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN_SHAPE.test(value);
}

/** What is stored in place of a secret. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Google's id for an account, as we keep it: hashed, so the table holds
 * nothing that could be matched to a Google account from outside.
 */
export function hashGoogleSub(sub: string): string {
  return createHash("sha256").update(`google:${sub}`).digest("hex");
}

/** A short id for a row, with a letter saying what it is. Not a secret. */
export function newId(kind: "a" | "m" | "j"): string {
  return `${kind}-${randomBytes(8).toString("hex")}`;
}
