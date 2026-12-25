/**
 * Stage 1 of real families: setting one up, signing in, and her link.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { beginSignIn, challengeFor, finishSignIn, readIdToken, safeNext, SignInError, type Pending } from "../lib/auth/google";
import { hashToken, isToken } from "../lib/auth/tokens";
import { newPersonalLink } from "../lib/family/invite";
import { NEVER_CALLED, viewOf } from "../lib/family/resolve";
import { readSetup, tidyPhone } from "../lib/family/setup";
import { INVITE_LINE, inviteMessage } from "../lib/i18n/invite";
import { SPEECH_LANGS } from "../lib/i18n/languages";
import { FilePeople } from "../lib/people/file";
import type { MemberRecord } from "../lib/people/shared";
import { isLine, isVisitorLine, newFamilyLine, newLine } from "../lib/store/line";
import { buildSnapshot } from "../lib/store/shared";

const NOW = new Date("2026-12-26T04:30:00Z");

describe("a family's line", () => {
  it("is a line no visitor's cookie can name", () => {
    const family = newFamilyLine();
    expect(isLine(family)).toBe(true);
    expect(isVisitorLine(family)).toBe(false);
    expect(isVisitorLine(newLine())).toBe(true);
    expect(isVisitorLine("our-family-2026")).toBe(true);
    expect(isVisitorLine("f-anything-at-all")).toBe(false);
    expect(newFamilyLine()).not.toBe(family);
  });
});

describe("what is typed when a family is set up", () => {
  const good = {
    you: { name: " Karthik ", youAre: "son", reads: "en" },
    her: { name: "Amma", kin: "mother", lang: "te", place: "Guntur", phone: "98480 12345" },
  };

  it("is tidied and accepted", () => {
    const read = readSetup(good);
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(read.input.you).toMatchObject({ name: "Karthik", youAre: "son", reads: "en" });
    expect(read.input.her).toMatchObject({ name: "Amma", kin: "mother", lang: "te", place: "Guntur", phone: "+919848012345" });
  });

  it("names the first thing that is wrong", () => {
    const wrong = (change: (g: typeof good) => unknown) => {
      const copy = structuredClone(good);
      change(copy);
      const read = readSetup(copy);
      return read.ok ? "ok" : read.problem;
    };
    expect(wrong((g) => (g.you.name = ""))).toBe("your_name");
    expect(wrong((g) => (g.her.name = "   "))).toBe("her_name");
    expect(wrong((g) => (g.her.lang = "xx"))).toBe("her_language");
    expect(wrong((g) => (g.her.kin = "boss"))).toBe("kin");
    expect(wrong((g) => (g.her.phone = "12345"))).toBe("phone");
    expect(readSetup(null).ok).toBe(false);
  });

  it("leaves the phone number out when none is given", () => {
    const read = readSetup({ ...good, her: { ...good.her, phone: "" } });
    expect(read.ok && read.input.her.phone).toBeUndefined();
  });

  it("reads an Indian mobile number however it is written", () => {
    for (const written of ["9848012345", "98480 12345", "+91 98480-12345", "919848012345", "09848012345"]) {
      expect(tidyPhone(written)).toBe("+919848012345");
    }
    for (const bad of ["", "12345", "1234567890", "98480123456", "phone"]) expect(tidyPhone(bad)).toBeUndefined();
  });

  it("does not let markup through in a name", () => {
    const read = readSetup({ ...good, her: { ...good.her, name: "<b>Amma</b>" } });
    expect(read.ok && read.input.her.name).toBe("b Amma /b");
  });
});

describe("a real family on the screens", () => {
  const base = { familyId: "f-1", organiser: false, accountId: null, tone: "ink" as const, createdAt: NOW.toISOString() };
  const records: MemberRecord[] = [
    { ...base, id: "m-you", role: "family", organiser: true, name: "Karthik", lang: "en", gender: "male" },
    { ...base, id: "m-amma", role: "elder", name: "Amma", nameNative: "అమ్మ", lang: "te", place: "Guntur", phone: "+919848012345" },
    { ...base, id: "m-sis", role: "family", name: "Anu", lang: "en" },
  ];

  it("is seen from the asker's seat", () => {
    const view = viewOf(records, "m-sis");
    expect(view.sample).toBe(false);
    expect(view.you.id).toBe("m-sis");
    expect(view.members.map((m) => m.id)).toEqual(["m-you", "m-amma"]);
    expect(view.elders.map((m) => m.id)).toEqual(["m-amma"]);
    expect(view.byId("m-amma")?.name.te).toBe("అమ్మ");
    expect(view.byId("m-sis")?.id).toBe("m-sis");
    expect(view.byId("nobody")).toBeUndefined();
  });

  it("speaks of the organiser on her own phone", () => {
    const view = viewOf(records, "m-amma");
    expect(view.you.id).toBe("m-you");
    expect(view.elders.map((m) => m.id)).toEqual(["m-amma"]);
  });

  it("starts with no borrowed words, calls or promises", () => {
    const view = viewOf(records, "m-you");
    expect(view.base.words).toEqual([]);
    expect(view.base.booked).toEqual([]);
    expect(view.base.week).toEqual({ realCalls: 0, minutesTogether: 0, streakWeeks: 0 });
    expect(view.base.bonds).toEqual([{ memberId: "m-amma", daysSince: NEVER_CALLED, callsThisMonth: 0 }]);
  });

  it("counts only its own real calls", () => {
    const view = viewOf(records, "m-you");
    const snapshot = buildSnapshot(
      { words: [], replies: [], calls: [{ id: "c-1", withId: "m-amma", minutes: 15, at: NOW.toISOString() }] },
      NOW,
      view.base,
    );
    expect(snapshot.words).toEqual([]);
    expect(snapshot.week).toMatchObject({ realCalls: 1, minutesTogether: 15 });
    expect(snapshot.bonds[0]).toMatchObject({ memberId: "m-amma", daysSince: 0, callsThisMonth: 1 });
    expect(snapshot.you.id).toBe("m-you");
  });
});

describe("her link", () => {
  let dir: string;
  let people: FilePeople;
  beforeEach(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "maa-link-"));
    people = new FilePeople(dir);
  });
  afterEach(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  it("carries a token whose hash, and only whose hash, is kept", async () => {
    const family = await people.createFamily({ name: "Ours", createdBy: null });
    const amma = await people.addMember({ familyId: family.id, role: "elder", name: "Amma", lang: "te" });
    const link = await newPersonalLink(people, family.id, amma.id, "https://maa-calling.vercel.app/");
    const token = link.split("/join/")[1];
    expect(link.startsWith("https://maa-calling.vercel.app/join/")).toBe(true);
    expect(isToken(token)).toBe(true);
    expect(await people.invite(hashToken(token))).toMatchObject({ memberId: amma.id, kind: "personal" });
    expect(await fs.readFile(path.join(dir, "people.json"), "utf8")).not.toContain(token);
    expect(link).not.toContain(family.id);
  });

  it("makes the link before it stop working", async () => {
    const family = await people.createFamily({ name: "Ours", createdBy: null });
    const amma = await people.addMember({ familyId: family.id, role: "elder", name: "Amma", lang: "te" });
    const first = (await newPersonalLink(people, family.id, amma.id, "https://x.test")).split("/join/")[1];
    const second = (await newPersonalLink(people, family.id, amma.id, "https://x.test")).split("/join/")[1];
    expect(await people.useInvite(hashToken(first))).toBeNull();
    expect(await people.useInvite(hashToken(second))).toMatchObject({ memberId: amma.id });
  });

  it("goes out with a line in her own language and the link on its own line", () => {
    for (const lang of SPEECH_LANGS) {
      expect(INVITE_LINE[lang].length).toBeGreaterThan(20);
      if (lang !== "en") expect(INVITE_LINE[lang]).not.toMatch(/[A-Za-z]/);
    }
    const message = inviteMessage("అమ్మ", "te", "https://x.test/join/abc");
    expect(message.startsWith("అమ్మ, ")).toBe(true);
    expect(message.split("\n")).toHaveLength(2);
    expect(message.split("\n")[1]).toBe("https://x.test/join/abc");
  });
});

describe("signing in with Google", () => {
  const config = { clientId: "client-123.apps.googleusercontent.com", clientSecret: "shh" };
  const redirect = "https://maa-calling.vercel.app/auth/google/callback";
  const token = (claims: Record<string, unknown>) =>
    `h.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.s`;
  const claims = (pending: Pending, over: Record<string, unknown> = {}) => ({
    iss: "https://accounts.google.com",
    aud: config.clientId,
    exp: Math.floor(NOW.getTime() / 1000) + 600,
    nonce: pending.nonce,
    sub: "1098765432101234567",
    given_name: "Karthik",
    ...over,
  });

  it("asks only for who it is, never for an email, with every guard in place", () => {
    const { url, pending } = beginSignIn(config, redirect, "/start");
    const asked = new URL(url);
    expect(asked.origin + asked.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(asked.searchParams.get("scope")).toBe("openid profile");
    expect(asked.searchParams.get("scope")).not.toContain("email");
    expect(asked.searchParams.get("state")).toBe(pending.state);
    expect(asked.searchParams.get("nonce")).toBe(pending.nonce);
    expect(asked.searchParams.get("code_challenge")).toBe(challengeFor(pending.verifier));
    expect(asked.searchParams.get("code_challenge_method")).toBe("S256");
    expect(asked.searchParams.get("redirect_uri")).toBe(redirect);
    expect(url).not.toContain(pending.verifier);
    expect(beginSignIn(config, redirect, "/start").pending.state).not.toBe(pending.state);
  });

  it("only ever returns to a page of this site", () => {
    expect(safeNext("/start")).toBe("/start");
    expect(safeNext("/en/family")).toBe("/en/family");
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil", "javascript:alert(1)", "", null, 7]) {
      expect(safeNext(bad)).toBe("/start");
    }
  });

  it("accepts Google's answer only when every claim fits", () => {
    const { pending } = beginSignIn(config, redirect, "/start");
    expect(readIdToken(token(claims(pending)), config, pending.nonce, NOW)).toEqual({ sub: "1098765432101234567", name: "Karthik" });
    const refused = (over: Record<string, unknown>) => () => readIdToken(token(claims(pending, over)), config, pending.nonce, NOW);
    expect(refused({ aud: "someone-else" })).toThrow(SignInError);
    expect(refused({ iss: "https://accounts.example.com" })).toThrow(SignInError);
    expect(refused({ exp: Math.floor(NOW.getTime() / 1000) - 1 })).toThrow(SignInError);
    expect(refused({ nonce: "another" })).toThrow(SignInError);
    expect(refused({ sub: "" })).toThrow(SignInError);
    expect(() => readIdToken("not-a-token", config, pending.nonce, NOW)).toThrow(SignInError);
  });

  it("keeps a first name only, and has one ready when Google gives none", () => {
    const { pending } = beginSignIn(config, redirect, "/start");
    expect(readIdToken(token(claims(pending, { given_name: undefined, name: "Karthik Rao" })), config, pending.nonce, NOW).name).toBe("Karthik");
    expect(readIdToken(token(claims(pending, { given_name: undefined })), config, pending.nonce, NOW).name).toBe("Friend");
  });

  it("swaps the code with the verifier only this browser holds", async () => {
    const { pending } = beginSignIn(config, redirect, "/start");
    let sent: URLSearchParams | undefined;
    const send = (async (_url: RequestInfo | URL, init?: RequestInit) => {
      sent = init?.body as URLSearchParams;
      return new Response(JSON.stringify({ id_token: token({ ...claims(pending), exp: Math.floor(Date.now() / 1000) + 600 }) }), { status: 200 });
    }) as typeof fetch;
    const identity = await finishSignIn(config, redirect, "the-code", pending, send);
    expect(identity.name).toBe("Karthik");
    expect(sent?.get("code_verifier")).toBe(pending.verifier);
    expect(sent?.get("code")).toBe("the-code");
    expect(sent?.get("grant_type")).toBe("authorization_code");

    const refuse = (async () => new Response("no", { status: 400 })) as typeof fetch;
    await expect(finishSignIn(config, redirect, "bad", pending, refuse)).rejects.toThrow(SignInError);
  });
});
