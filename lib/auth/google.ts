/**
 * Signing in with Google, for the one person who sets a family up.
 *
 * The standard OpenID Connect code flow, with the three guards it calls for:
 * a random `state` against a forged return, a `nonce` tied to the id token,
 * and PKCE so a stolen code is useless without this browser's verifier.
 *
 * Only `openid profile` is asked for. No email is requested, so none can be
 * stored: what is kept is a hash of Google's id for the account and a first
 * name (lib/auth/tokens.ts).
 *
 * This file is plain logic. The two routes under app/auth/google use it.
 */
import { createHash, randomBytes } from "node:crypto";
import { env } from "../sarvam/config";

const AUTHORISE = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = "https://oauth2.googleapis.com/token";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

export interface GoogleConfig {
  clientId: string;
  clientSecret: string;
}

/** Undefined until GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set. */
export function googleConfig(): GoogleConfig | undefined {
  const clientId = env("GOOGLE_CLIENT_ID");
  const clientSecret = env("GOOGLE_CLIENT_SECRET");
  return clientId && clientSecret ? { clientId, clientSecret } : undefined;
}

/** What this browser must hold while it is away at Google. */
export interface Pending {
  state: string;
  nonce: string;
  verifier: string;
  /** Where to go afterwards. Always a path on this site. */
  next: string;
}

const random = () => randomBytes(24).toString("base64url");

export function challengeFor(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

/** Only a path on this site may follow sign-in: never another site's address. */
export function safeNext(next: unknown): string {
  const path = typeof next === "string" ? next : "";
  return /^\/(?!\/)[A-Za-z0-9/_\-?=&.%]*$/.test(path) ? path : "/start";
}

export function beginSignIn(config: GoogleConfig, redirectUri: string, next: unknown): { url: string; pending: Pending } {
  const pending: Pending = { state: random(), nonce: random(), verifier: random(), next: safeNext(next) };
  const url = new URL(AUTHORISE);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid profile",
    state: pending.state,
    nonce: pending.nonce,
    code_challenge: challengeFor(pending.verifier),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return { url: url.toString(), pending };
}

export interface GoogleIdentity {
  /** Google's id for the account. Hashed before it is stored. */
  sub: string;
  /** A first name to greet them by. */
  name: string;
}

export class SignInError extends Error {}

/** The claims inside an id token. It came straight from Google over TLS, so its signature is not rechecked. */
export function readIdToken(idToken: string, config: GoogleConfig, nonce: string, now: Date = new Date()): GoogleIdentity {
  const [, payload] = idToken.split(".");
  let claims: Record<string, unknown>;
  try {
    claims = JSON.parse(Buffer.from(payload ?? "", "base64url").toString("utf8")) as Record<string, unknown>;
  } catch {
    throw new SignInError("Google's answer could not be read.");
  }
  if (!ISSUERS.includes(String(claims.iss))) throw new SignInError("That answer was not from Google.");
  if (claims.aud !== config.clientId) throw new SignInError("That answer was meant for another site.");
  if (typeof claims.exp !== "number" || claims.exp * 1000 <= now.getTime()) throw new SignInError("That answer has run out.");
  if (claims.nonce !== nonce) throw new SignInError("That answer does not belong to this sign-in.");
  if (typeof claims.sub !== "string" || claims.sub === "") throw new SignInError("Google did not say who signed in.");
  const given = typeof claims.given_name === "string" ? claims.given_name : typeof claims.name === "string" ? claims.name : "";
  return { sub: claims.sub, name: given.trim().split(/\s+/)[0]?.slice(0, 40) || "Friend" };
}

/** Swaps the code Google sent back for an identity. */
export async function finishSignIn(
  config: GoogleConfig,
  redirectUri: string,
  code: string,
  pending: Pending,
  send: typeof fetch = fetch,
): Promise<GoogleIdentity> {
  const response = await send(TOKEN, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
      code_verifier: pending.verifier,
    }),
    cache: "no-store",
  });
  if (!response.ok) throw new SignInError(`Google refused the sign-in (${response.status}).`);
  const body = (await response.json()) as { id_token?: string };
  if (!body.id_token) throw new SignInError("Google sent no identity.");
  return readIdToken(body.id_token, config, pending.nonce);
}

/** The address Google sends the browser back to. It must be one of those registered in Google Cloud. */
export function redirectUriFor(request: Request): string {
  const site = env("NEXT_PUBLIC_SITE_URL");
  const asked = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? asked.host;
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  const origin = local ? `http://${host}` : (site ?? `https://${host}`).replace(/\/+$/, "");
  return `${origin}/auth/google/callback`;
}
