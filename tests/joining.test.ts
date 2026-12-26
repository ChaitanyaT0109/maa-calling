/**
 * Stage 3: her number for the Call button, the link for the family group, and
 * asking to join. Opening a group link lets nobody in; the organiser's yes does.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resolveWho } from "../lib/auth/who";
import { hashToken, isToken, newToken } from "../lib/auth/tokens";
import { newGroupLink, newPersonalLink } from "../lib/family/invite";
import { showPhone } from "../lib/family/phone";
import { ASK } from "../lib/i18n/ask";
import { GROUP_LINE, groupMessage } from "../lib/i18n/invite";
import { UI_LANGS } from "../lib/i18n/languages";
import { FilePeople } from "../lib/people/file";
import { inviteProblem, MOST_WAITING } from "../lib/people/shared";
import { SupabasePeople } from "../lib/people/supabase";
import { Supabase } from "../lib/supabase/rest";

const NOW = new Date("2026-12-26T04:30:00Z");

describe("her number", () => {
  it("is shown the way people read a mobile number", () => {
    expect(showPhone("+919848012345")).toBe("+91 98480 12345");
    expect(showPhone("something else")).toBe("something else");
  });
});

describe("people kept in files", () => {
  let dir: string;
  let people: FilePeople;
  let familyId: string;
  let ammaId: string;
  beforeEach(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "maa-join-"));
    people = new FilePeople(dir);
    const family = await people.createFamily({ name: "Ours", createdBy: null });
    familyId = family.id;
    await people.addMember({ familyId, role: "family", organiser: true, name: "Ravi", lang: "en" });
    ammaId = (await people.addMember({ familyId, role: "elder", name: "Amma", lang: "te" })).id;
  });
  afterEach(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  it("changes and clears the number the Call button rings, only inside the family", async () => {
    expect(await people.setPhone(familyId, ammaId, "+919848012345")).toBe(true);
    expect((await people.member(ammaId))?.phone).toBe("+919848012345");
    expect(await people.setPhone(familyId, ammaId, undefined)).toBe(true);
    expect((await people.member(ammaId))?.phone).toBeUndefined();
    expect(await people.setPhone("f-another-family", ammaId, "+919848012345")).toBe(false);
    expect((await people.member(ammaId))?.phone).toBeUndefined();
  });

  it("makes a group link that can be opened many times and lets nobody in by itself", async () => {
    const link = await newGroupLink(people, familyId, "https://x.test/");
    const token = link.split("/join/")[1];
    expect(isToken(token)).toBe(true);
    const invite = await people.invite(hashToken(token));
    expect(invite).toMatchObject({ kind: "group", memberId: null, familyId });
    expect(inviteProblem(invite, NOW)).toBeNull();
    // It is not a way in: taking it as a personal link does nothing.
    expect(await people.useInvite(hashToken(token))).toBeNull();
    expect(await fs.readFile(path.join(dir, "people.json"), "utf8")).not.toContain(token);
  });

  it("cancels the group link before it when a new one is made, and leaves personal links alone", async () => {
    const herLink = (await newPersonalLink(people, familyId, ammaId, "https://x.test")).split("/join/")[1];
    const first = (await newGroupLink(people, familyId, "https://x.test")).split("/join/")[1];
    const second = (await newGroupLink(people, familyId, "https://x.test")).split("/join/")[1];
    expect(inviteProblem(await people.invite(hashToken(first)), NOW)).toBe("cancelled");
    expect(inviteProblem(await people.invite(hashToken(second)), NOW)).toBeNull();
    expect(inviteProblem(await people.invite(hashToken(herLink)), NOW)).toBeNull();
  });

  it("keeps a request waiting until it is answered, once", async () => {
    const device = newToken();
    const asked = await people.createJoinRequest({ familyId, name: "Anu", lang: "te", tokenHash: hashToken(device), now: NOW });
    expect(await people.joinRequests(familyId)).toEqual([asked]);
    expect(await people.joinRequestByToken(hashToken(device))).toMatchObject({ id: asked.id, decidedAt: null });
    // Until the answer, the device that asked is nobody.
    expect((await resolveWho(people, device, NOW)).kind).toBe("visitor");

    expect(await people.decideJoinRequest(asked.id, true, NOW)).toBe(true);
    expect(await people.decideJoinRequest(asked.id, false, NOW)).toBe(false);
    expect(await people.joinRequests(familyId)).toEqual([]);
    expect(await people.joinRequest(asked.id)).toMatchObject({ accepted: true, decidedAt: NOW.toISOString() });
    expect(await fs.readFile(path.join(dir, "people.json"), "utf8")).not.toContain(device);
  });

  it("lets the device that asked in, and only that one, when a session is made under its token", async () => {
    const device = newToken();
    const asked = await people.createJoinRequest({ familyId, name: "Anu", lang: "te", tokenHash: hashToken(device), now: NOW });
    await people.decideJoinRequest(asked.id, true, NOW);
    const anu = await people.addMember({ familyId, role: "family", name: asked.name, lang: "te" });
    await people.createSession({ tokenHash: asked.tokenHash, familyId, memberId: anu.id, accountId: null, now: NOW });

    const who = await resolveWho(people, device, NOW);
    expect(who.kind === "member" && who.member.id).toBe(anu.id);
    expect((await resolveWho(people, newToken(), NOW)).kind).toBe("visitor");
  });

  it("does not let a declined device in", async () => {
    const device = newToken();
    const asked = await people.createJoinRequest({ familyId, name: "Stranger", tokenHash: hashToken(device), now: NOW });
    await people.decideJoinRequest(asked.id, false, NOW);
    expect((await resolveWho(people, device, NOW)).kind).toBe("visitor");
    expect(await people.joinRequestByToken(hashToken(device))).toMatchObject({ accepted: false });
  });

  it("forgets a family's requests when the family is deleted", async () => {
    await people.createJoinRequest({ familyId, name: "Anu", tokenHash: "h", now: NOW });
    await people.deleteFamily(familyId);
    expect(await people.joinRequests(familyId)).toEqual([]);
  });

  it("allows only a handful to wait at once", () => {
    expect(MOST_WAITING).toBeGreaterThanOrEqual(5);
    expect(MOST_WAITING).toBeLessThanOrEqual(20);
  });
});

describe("people in the hosted database", () => {
  const config = { url: "https://db.example", key: "k" };
  type Sent = { method: string; url: string; body?: Record<string, unknown> };
  function fake(answer: (sent: Sent) => Response | undefined) {
    const sent: Sent[] = [];
    const send = (async (url: RequestInfo | URL, init?: RequestInit) => {
      const entry: Sent = { method: init?.method ?? "GET", url: String(url), body: init?.body ? JSON.parse(String(init.body)) : undefined };
      sent.push(entry);
      return answer(entry) ?? new Response("[]", { status: 200 });
    }) as typeof fetch;
    return { people: new SupabasePeople(new Supabase(config, send)), sent };
  }

  it("answers a request with one statement that only a waiting request can match", async () => {
    const { people, sent } = fake((s) => (s.method === "PATCH" ? new Response(JSON.stringify([{ id: "j-1" }]), { status: 200 }) : undefined));
    expect(await people.decideJoinRequest("j-1", true, NOW)).toBe(true);
    expect(sent[0].url).toContain("/join_requests?id=eq.j-1&decided_at=is.null");
    expect(sent[0].body).toEqual({ decided_at: NOW.toISOString(), accepted: true });

    const late = fake(() => new Response("[]", { status: 200 }));
    expect(await late.people.decideJoinRequest("j-1", false, NOW)).toBe(false);
  });

  it("keeps a request where the table has no place for the language it was made in", async () => {
    const missing = new Response(JSON.stringify({ code: "PGRST204", message: "Could not find the 'lang' column of 'join_requests' in the schema cache" }), { status: 400 });
    const { people, sent } = fake((s) => (s.method === "POST" && "lang" in (s.body ?? {}) ? missing : undefined));
    const asked = await people.createJoinRequest({ familyId: "f-1", name: "Anu", lang: "te", tokenHash: "h", now: NOW });
    expect(asked.lang).toBeUndefined();
    const writes = sent.filter((s) => s.method === "POST");
    expect(writes).toHaveLength(2);
    expect(writes[1].body).toMatchObject({ family_id: "f-1", name: "Anu", token_hash: "h", accepted: null });
    expect(writes[1].body).not.toHaveProperty("lang");
  });

  it("reads the waiting requests of one family, oldest first, and cancels only group links", async () => {
    const { people, sent } = fake(() => undefined);
    await people.joinRequests("f-1");
    expect(sent[0].url).toContain("/join_requests?select=*&family_id=eq.f-1&decided_at=is.null&order=created_at.asc");
    await people.cancelGroupInvites("f-1", NOW);
    expect(sent[1].url).toContain("/invites?family_id=eq.f-1&kind=eq.group&revoked_at=is.null");
    expect(sent[1].body).toEqual({ revoked_at: NOW.toISOString() });
  });

  it("changes a number only for someone found in that family", async () => {
    const row = { id: "m-1", family_id: "f-1", role: "elder", organiser: false, account_id: null, created_at: NOW.toISOString(), record: { name: "Amma", lang: "te", tone: "leaf" } };
    const { people, sent } = fake((s) => (s.method === "GET" && s.url.includes("family_id=eq.f-1") ? new Response(JSON.stringify([row]), { status: 200 }) : undefined));
    expect(await people.setPhone("f-1", "m-1", "+919848012345")).toBe(true);
    expect(sent[1].method).toBe("PATCH");
    expect(sent[1].url).toContain("/members?id=eq.m-1&family_id=eq.f-1");
    expect(sent[1].body).toEqual({ record: { name: "Amma", lang: "te", tone: "leaf", phone: "+919848012345" } });
    expect(await people.setPhone("f-other", "m-1", "+919848012345")).toBe(false);
    expect(sent.filter((s) => s.method === "PATCH")).toHaveLength(1);
  });
});

describe("the words that go with a group link, and the page it leads to", () => {
  it("are written in all five reading languages", () => {
    for (const lang of UI_LANGS) {
      expect(GROUP_LINE[lang].length).toBeGreaterThan(30);
      const page = ASK[lang];
      expect(page.title("Ravi")).toContain("Ravi");
      expect(page.body("Ravi")).toContain("OTP");
      expect(page.waitingTitle("Ravi")).toContain("Ravi");
      for (const line of [page.yourName, page.reads, page.ask, page.waitingBody, page.already, page.failed, page.full]) {
        expect(line.length).toBeGreaterThan(3);
      }
    }
    expect(groupMessage("te", "https://x.test/join/abc").split("\n")).toEqual([GROUP_LINE.te, "https://x.test/join/abc"]);
    expect(groupMessage("ml", "https://x.test/join/abc")).toContain(GROUP_LINE.en);
  });
});
