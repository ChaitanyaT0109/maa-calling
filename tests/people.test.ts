/**
 * Families of their own: who is in one, how a device gets in, and what each
 * kind of visitor may do. These are the rules the privacy of a real family
 * rests on, so they are checked without a browser or a database.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { hashGoogleSub, hashToken, isToken, newId, newToken } from "../lib/auth/tokens";
import { may, resolveWho, type Action, type Who } from "../lib/auth/who";
import { firstLetter, toMember } from "../lib/family/member";
import { FilePeople } from "../lib/people/file";
import { inviteProblem, INVITE_DAYS, SESSION_DAYS, sessionAlive, type MemberRecord } from "../lib/people/shared";
import { SupabasePeople } from "../lib/people/supabase";
import { Supabase } from "../lib/supabase/rest";

const NOW = new Date("2026-12-26T04:30:00Z");
const later = (days: number, from: Date = NOW) => new Date(from.getTime() + days * 24 * 60 * 60 * 1000);

describe("tokens", () => {
  it("are long, different every time, and safe in a link", () => {
    const tokens = new Set(Array.from({ length: 200 }, newToken));
    expect(tokens.size).toBe(200);
    for (const token of tokens) {
      expect(isToken(token)).toBe(true);
      expect(encodeURIComponent(token)).toBe(token);
    }
  });

  it("are refused when they are the wrong shape", () => {
    for (const bad of ["", "short", "a".repeat(21), "a".repeat(23), "has space in it 1234567", "x&y=1aaaaaaaaaaaaaaaaaa", 7, null, undefined]) {
      expect(isToken(bad)).toBe(false);
    }
  });

  it("are kept only as a hash that does not give the token away", () => {
    const token = newToken();
    const hash = hashToken(token);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain(token);
    expect(hashToken(token)).toBe(hash);
    expect(hashToken(newToken())).not.toBe(hash);
  });

  it("keep Google's account id as a hash, apart from session hashes", () => {
    expect(hashGoogleSub("1234567890")).toMatch(/^[0-9a-f]{64}$/);
    expect(hashGoogleSub("1234567890")).not.toBe(hashToken("1234567890"));
    expect(newId("m")).toMatch(/^m-[0-9a-f]{16}$/);
  });
});

describe("links and sessions over time", () => {
  const invite = { kind: "personal" as const, expiresAt: later(INVITE_DAYS).toISOString(), usedAt: null, revokedAt: null };

  it("a personal link works for a week, once, unless cancelled", () => {
    expect(inviteProblem(null, NOW)).toBe("unknown");
    expect(inviteProblem(invite, NOW)).toBeNull();
    expect(inviteProblem(invite, later(INVITE_DAYS - 0.01))).toBeNull();
    expect(inviteProblem(invite, later(INVITE_DAYS))).toBe("expired");
    expect(inviteProblem({ ...invite, usedAt: NOW.toISOString() }, NOW)).toBe("used");
    expect(inviteProblem({ ...invite, revokedAt: NOW.toISOString() }, NOW)).toBe("cancelled");
  });

  it("a group link can be opened by many, because it only lets them ask", () => {
    expect(inviteProblem({ ...invite, kind: "group", usedAt: NOW.toISOString() }, NOW)).toBeNull();
  });

  it("a device stays signed in for a month after it was last used", () => {
    const session = { lastSeenAt: NOW.toISOString(), revokedAt: null };
    expect(sessionAlive(session, later(SESSION_DAYS - 1))).toBe(true);
    expect(sessionAlive(session, later(SESSION_DAYS))).toBe(false);
    expect(sessionAlive({ ...session, revokedAt: NOW.toISOString() }, NOW)).toBe(false);
    expect(sessionAlive(null, NOW)).toBe(false);
  });
});

describe("people kept in files", () => {
  let dir: string;
  let people: FilePeople;

  beforeEach(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "maa-people-"));
    people = new FilePeople(dir);
  });
  afterEach(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  async function aFamily(name = "Our family") {
    const account = await people.createAccount({ googleSub: hashGoogleSub(name), name: "Karthik" });
    const family = await people.createFamily({ name, createdBy: account.id });
    const you = await people.addMember({ familyId: family.id, role: "family", name: "Karthik", lang: "en", organiser: true, accountId: account.id });
    const amma = await people.addMember({ familyId: family.id, role: "elder", name: "Amma", nameNative: "అమ్మ", lang: "te", place: "Guntur", kin: "mother" });
    return { account, family, you, amma };
  }

  it("sets a family up and finds its people again", async () => {
    const { account, family, you, amma } = await aFamily();
    expect(await people.family(family.id)).toMatchObject({ name: "Our family", createdBy: account.id });
    expect((await people.members(family.id)).map((m) => m.name)).toEqual(["Karthik", "Amma"]);
    expect(await people.memberOfAccount(account.id)).toMatchObject({ id: you.id, organiser: true });
    expect(await people.accountByGoogle(hashGoogleSub("Our family"))).toMatchObject({ id: account.id });
    expect(amma.tone).not.toBe(you.tone);
    expect(amma.organiser).toBe(false);
  });

  it("never writes a token or Google's id to disk", async () => {
    const { family, amma } = await aFamily();
    const link = newToken();
    const session = newToken();
    await people.createInvite({ tokenHash: hashToken(link), familyId: family.id, memberId: amma.id, kind: "personal" });
    await people.createSession({ tokenHash: hashToken(session), familyId: family.id, memberId: amma.id, accountId: null });
    const onDisk = await fs.readFile(path.join(dir, "people.json"), "utf8");
    expect(onDisk).not.toContain(link);
    expect(onDisk).not.toContain(session);
    expect(onDisk).toContain(hashToken(link));
  });

  it("lets a personal link in once, and never twice", async () => {
    const { family, amma } = await aFamily();
    const link = hashToken(newToken());
    await people.createInvite({ tokenHash: link, familyId: family.id, memberId: amma.id, kind: "personal", now: NOW });
    expect(await people.useInvite(link, NOW)).toMatchObject({ memberId: amma.id, familyId: family.id });
    expect(await people.useInvite(link, NOW)).toBeNull();
    expect(inviteProblem(await people.invite(link), NOW)).toBe("used");
  });

  it("gives one link to only one of two devices that open it at the same moment", async () => {
    const { family, amma } = await aFamily();
    const link = hashToken(newToken());
    await people.createInvite({ tokenHash: link, familyId: family.id, memberId: amma.id, kind: "personal", now: NOW });
    const results = await Promise.all(Array.from({ length: 6 }, () => people.useInvite(link, NOW)));
    expect(results.filter(Boolean)).toHaveLength(1);
  });

  it("refuses a link that has run out, was cancelled, or was never made", async () => {
    const { family, amma } = await aFamily();
    const old = hashToken(newToken());
    const cancelled = hashToken(newToken());
    await people.createInvite({ tokenHash: old, familyId: family.id, memberId: amma.id, kind: "personal", now: NOW });
    await people.createInvite({ tokenHash: cancelled, familyId: family.id, memberId: amma.id, kind: "personal", now: NOW });
    expect(await people.useInvite(old, later(INVITE_DAYS + 1))).toBeNull();
    await people.cancelInvites(family.id, amma.id, NOW);
    expect(await people.useInvite(cancelled, NOW)).toBeNull();
    expect(await people.useInvite(hashToken(newToken()), NOW)).toBeNull();
  });

  it("does not let a group link seat anyone by itself", async () => {
    const { family } = await aFamily();
    const link = hashToken(newToken());
    await people.createInvite({ tokenHash: link, familyId: family.id, memberId: null, kind: "group", now: NOW });
    expect(await people.useInvite(link, NOW)).toBeNull();
  });

  it("keeps one family's people, links and devices out of another's", async () => {
    const first = await aFamily("First");
    const second = await aFamily("Second");
    await people.createSession({ tokenHash: hashToken(newToken()), familyId: first.family.id, memberId: first.amma.id, accountId: null });
    await people.createInvite({ tokenHash: hashToken(newToken()), familyId: first.family.id, memberId: first.amma.id, kind: "personal" });
    expect((await people.members(second.family.id)).map((m) => m.id)).toEqual([second.you.id, second.amma.id]);
    expect(await people.sessions(second.family.id)).toEqual([]);
    expect(await people.invites(second.family.id)).toEqual([]);
    await expect(people.addMember({ familyId: "no-such-family", role: "elder", name: "X", lang: "hi" })).rejects.toThrow();
  });

  it("signs a person's devices out, and deleting a family removes everything of it", async () => {
    const { family, amma } = await aFamily();
    const token = newToken();
    await people.createSession({ tokenHash: hashToken(token), familyId: family.id, memberId: amma.id, accountId: null, now: NOW });
    expect((await resolveWho(people, token, NOW)).kind).toBe("member");
    await people.endSessionsOf(family.id, amma.id, NOW);
    expect((await resolveWho(people, token, NOW)).kind).toBe("visitor");

    const { account } = await aFamily("Second family");
    const other = await people.accountByGoogle(hashGoogleSub("Second family"));
    expect(other?.id).toBe(account.id);

    await people.deleteFamily(family.id);
    expect(await people.family(family.id)).toBeNull();
    expect(await people.members(family.id)).toEqual([]);
    expect(await people.invites(family.id)).toEqual([]);
    // The account its organiser signed in with goes too, and nobody else's does.
    expect(await people.accountByGoogle(hashGoogleSub("Our family"))).toBeNull();
    expect(await people.accountByGoogle(hashGoogleSub("Second family"))).not.toBeNull();
    const onDisk = await fs.readFile(path.join(dir, "people.json"), "utf8");
    expect(onDisk).not.toContain(hashGoogleSub("Our family"));
  });
});

describe("who is asking", () => {
  let dir: string;
  let people: FilePeople;

  beforeEach(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "maa-who-"));
    people = new FilePeople(dir);
  });
  afterEach(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  it("treats no token, a bad token and an unknown token as a visitor", async () => {
    for (const token of [undefined, "", "not-a-token", newToken()]) {
      expect(await resolveWho(people, token, NOW)).toEqual({ kind: "visitor" });
    }
  });

  it("knows a signed-in person before and after they set a family up", async () => {
    const account = await people.createAccount({ googleSub: hashGoogleSub("x"), name: "Karthik" });
    const token = newToken();
    await people.createSession({ tokenHash: hashToken(token), familyId: null, memberId: null, accountId: account.id, now: NOW });
    expect(await resolveWho(people, token, NOW)).toMatchObject({ kind: "account", account: { id: account.id } });

    const family = await people.createFamily({ name: "Ours", createdBy: account.id });
    const you = await people.addMember({ familyId: family.id, role: "family", name: "Karthik", lang: "en", organiser: true, accountId: account.id });
    await people.seatSession(hashToken(token), { familyId: family.id, memberId: you.id });
    expect(await resolveWho(people, token, NOW)).toMatchObject({ kind: "member", member: { id: you.id }, family: { id: family.id } });
  });

  it("drops a session that is too old or was ended", async () => {
    const family = await people.createFamily({ name: "Ours", createdBy: null });
    const amma = await people.addMember({ familyId: family.id, role: "elder", name: "Amma", lang: "te" });
    const token = newToken();
    await people.createSession({ tokenHash: hashToken(token), familyId: family.id, memberId: amma.id, accountId: null, now: NOW });
    expect((await resolveWho(people, token, later(SESSION_DAYS - 1))).kind).toBe("member");
    // Being used keeps it alive: a month is counted from the last visit.
    expect((await resolveWho(people, token, later(SESSION_DAYS + 5))).kind).toBe("member");
    expect((await resolveWho(people, token, later(3 * SESSION_DAYS))).kind).toBe("visitor");

    const other = newToken();
    await people.createSession({ tokenHash: hashToken(other), familyId: family.id, memberId: amma.id, accountId: null, now: NOW });
    await people.endSession(hashToken(other), NOW);
    expect((await resolveWho(people, other, NOW)).kind).toBe("visitor");
  });

  it("does not honour a seat in one family for another family", async () => {
    const first = await people.createFamily({ name: "First", createdBy: null });
    const second = await people.createFamily({ name: "Second", createdBy: null });
    const stranger = await people.addMember({ familyId: second.id, role: "family", name: "Stranger", lang: "en" });
    const token = newToken();
    await people.createSession({ tokenHash: hashToken(token), familyId: first.id, memberId: stranger.id, accountId: null, now: NOW });
    expect(await resolveWho(people, token, NOW)).toEqual({ kind: "visitor" });
  });
});

describe("what each kind of visitor may do", () => {
  const member = (over: Partial<MemberRecord>): Who => ({
    kind: "member",
    sessionHash: "h",
    family: { id: "fam", name: "Ours", createdBy: null, createdAt: NOW.toISOString() },
    member: { id: "m-1", familyId: "fam", role: "family", organiser: false, accountId: null, name: "N", lang: "en", tone: "ink", createdAt: NOW.toISOString(), ...over },
  });
  const allowed = (who: Who) =>
    (["leave-word", "hear-replies", "read-family", "act-as-family", "manage", "start-family"] as Action[]).filter((action) => may(who, action));

  it("her device can speak and listen, and nothing else", () => {
    expect(allowed(member({ role: "elder" }))).toEqual(["leave-word", "hear-replies"]);
  });

  it("an elder is never an organiser, whatever the record says", () => {
    expect(may(member({ role: "elder", organiser: true }), "manage")).toBe(false);
  });

  it("family can read and act, but only the organiser manages, and nobody speaks for her", () => {
    expect(allowed(member({ role: "family" }))).toEqual(["read-family", "act-as-family"]);
    expect(allowed(member({ role: "family", organiser: true }))).toEqual(["read-family", "act-as-family", "manage"]);
  });

  it("a signed-in person with no family can only set one up", () => {
    const who: Who = { kind: "account", sessionHash: "h", account: { id: "a-1", googleSub: "x", name: "K", createdAt: NOW.toISOString() } };
    expect(allowed(who)).toEqual(["start-family"]);
  });

  it("a visitor has the whole sample family and nothing to manage", () => {
    expect(allowed({ kind: "visitor" })).toEqual(["leave-word", "hear-replies", "read-family", "act-as-family"]);
  });
});

describe("a real person on the screens built for the sample family", () => {
  const amma: MemberRecord = {
    id: "m-1", familyId: "fam", role: "elder", organiser: false, accountId: null,
    name: "Amma", nameNative: "అమ్మ", lang: "te", place: "Guntur", kin: "mother", tone: "deep", createdAt: NOW.toISOString(),
  };

  it("uses her own script where the page is in her language, and the typed name elsewhere", () => {
    const member = toMember(amma);
    expect(member.name.te).toBe("అమ్మ");
    expect(member.name.en).toBe("Amma");
    expect(member.name.hi).toBe("Amma");
    expect(member.lang).toBe("te-IN");
    expect(member.initial).toBe("అ");
    expect(member.place.en).toBe("Guntur");
  });

  it("keeps the typed name for a language the family pages are not written in", () => {
    const member = toMember({ ...amma, lang: "bn", nameNative: "মা" });
    expect(Object.values(member.name).every((name) => name === "Amma")).toBe(true);
    expect(member.initial).toBe("মা");
    expect(member.lang).toBe("bn-IN");
  });

  it("takes one whole letter for the avatar, in any script", () => {
    expect(firstLetter("కార్తీక్")).toBe("కా");
    expect(firstLetter("  amma")).toBe("A");
    expect(firstLetter("")).toBe("?");
  });
});

describe("people in Supabase", () => {
  interface Seen { method: string; path: string; body?: unknown }
  function standIn(answer: (seen: Seen) => unknown = () => []) {
    const seen: Seen[] = [];
    const send = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      const entry: Seen = {
        method: init?.method ?? "GET",
        path: url.pathname + decodeURIComponent(url.search),
        body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined,
      };
      seen.push(entry);
      return new Response(JSON.stringify(answer(entry)), { status: 200 });
    }) as typeof fetch;
    return { seen, people: new SupabasePeople(new Supabase({ url: "https://example.supabase.co", key: "k" }, send)) };
  }

  it("takes a link with one statement that only an unused, live, personal link can pass", async () => {
    const { seen, people } = standIn(() => []);
    expect(await people.useInvite("abc123", NOW)).toBeNull();
    expect(seen).toHaveLength(1);
    expect(seen[0].method).toBe("PATCH");
    expect(seen[0].path).toContain("token_hash=eq.abc123");
    expect(seen[0].path).toContain("kind=eq.personal");
    expect(seen[0].path).toContain("used_at=is.null");
    expect(seen[0].path).toContain("revoked_at=is.null");
    expect(seen[0].path).toContain(`expires_at=gt.${NOW.toISOString()}`);
    expect(seen[0].body).toEqual({ used_at: NOW.toISOString() });
  });

  it("names the family on every list it reads", async () => {
    const { seen, people } = standIn(() => []);
    await people.members("fam-one");
    await people.invites("fam-one");
    await people.sessions("fam-one");
    expect(seen.map((s) => s.path.includes("family_id=eq.fam-one"))).toEqual([true, true, true]);
  });

  it("stores a session and an invite by their hash", async () => {
    const { seen, people } = standIn(() => []);
    const token = newToken();
    await people.createSession({ tokenHash: hashToken(token), familyId: "fam", memberId: "m-1", accountId: null, now: NOW });
    await people.createInvite({ tokenHash: hashToken(token), familyId: "fam", memberId: "m-1", kind: "personal", now: NOW });
    for (const call of seen) {
      expect(JSON.stringify(call.body)).not.toContain(token);
      expect(call.body).toMatchObject({ token_hash: hashToken(token) });
    }
    expect((seen[1].body as { expires_at: string }).expires_at).toBe(later(INVITE_DAYS).toISOString());
  });

  it("deletes one named family, then the accounts its people signed in with", async () => {
    const { seen, people } = standIn((entry) =>
      entry.method === "GET" ? [{ account_id: "a-1" }, { account_id: "a-1" }, { account_id: null }] : [],
    );
    await people.deleteFamily("fam-one");
    expect(seen.map((s) => `${s.method} ${s.path}`)).toEqual([
      "GET /rest/v1/members?select=account_id&family_id=eq.fam-one&account_id=not.is.null",
      "DELETE /rest/v1/families?id=eq.fam-one",
      'DELETE /rest/v1/accounts?id=in.("a-1")',
    ]);
  });

  it("deletes no account when nobody in the family had one", async () => {
    const { seen, people } = standIn(() => []);
    await people.deleteFamily("fam-two");
    expect(seen.filter((s) => s.method === "DELETE").map((s) => s.path)).toEqual(["/rest/v1/families?id=eq.fam-two"]);
  });
});
