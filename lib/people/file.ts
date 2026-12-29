/**
 * People kept on one machine, in a JSON file beside the words and calls.
 * Used for local work and tests, and whenever Supabase is not set up.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { newId } from "../auth/tokens";
import { newFamilyLine } from "../store/line";
import {
  inviteExpiry,
  inviteProblem,
  toneFor,
  type AccountRecord,
  type FamilyRecord,
  type InviteRecord,
  type JoinRequestRecord,
  type MemberRecord,
  type NewMember,
  type People,
  type SessionRecord,
} from "./shared";

interface Kept {
  accounts: AccountRecord[];
  families: FamilyRecord[];
  members: MemberRecord[];
  invites: InviteRecord[];
  sessions: SessionRecord[];
  requests: JoinRequestRecord[];
}

const NOTHING: Kept = { accounts: [], families: [], members: [], invites: [], sessions: [], requests: [] };

export class FilePeople implements People {
  /** Writes wait their turn, so two requests never overwrite each other. */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly dir: string) {}

  private get file(): string {
    return path.join(this.dir, "people.json");
  }

  private async read(): Promise<Kept> {
    try {
      return { ...structuredClone(NOTHING), ...(JSON.parse(await fs.readFile(this.file, "utf8")) as Partial<Kept>) };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return structuredClone(NOTHING);
      throw error;
    }
  }

  private change<T>(edit: (kept: Kept) => T): Promise<T> {
    const next = this.queue.then(async () => {
      const kept = await this.read();
      const result = edit(kept);
      await fs.mkdir(this.dir, { recursive: true });
      await fs.writeFile(this.file, JSON.stringify(kept, null, 2));
      return result;
    });
    // A failed write must not block every write after it.
    this.queue = next.catch(() => undefined);
    return next;
  }

  createAccount(input: { googleSub: string | null; name: string }): Promise<AccountRecord> {
    return this.change((kept) => {
      const account: AccountRecord = {
        id: newId("a"),
        googleSub: input.googleSub,
        name: input.name,
        createdAt: new Date().toISOString(),
      };
      kept.accounts.push(account);
      return account;
    });
  }

  async accountByGoogle(googleSub: string): Promise<AccountRecord | null> {
    return (await this.read()).accounts.find((account) => account.googleSub === googleSub) ?? null;
  }

  async account(id: string): Promise<AccountRecord | null> {
    return (await this.read()).accounts.find((account) => account.id === id) ?? null;
  }

  createFamily(input: { name: string; createdBy: string | null; id?: string }): Promise<FamilyRecord> {
    return this.change((kept) => {
      const family: FamilyRecord = {
        id: input.id ?? newFamilyLine(),
        name: input.name,
        createdBy: input.createdBy,
        createdAt: new Date().toISOString(),
      };
      if (kept.families.some((other) => other.id === family.id)) {
        throw new Error("That family already exists.");
      }
      kept.families.push(family);
      return family;
    });
  }

  async family(id: string): Promise<FamilyRecord | null> {
    return (await this.read()).families.find((family) => family.id === id) ?? null;
  }

  async deleteFamily(id: string): Promise<void> {
    await this.change((kept) => {
      const accounts = new Set(
        kept.members.filter((member) => member.familyId === id && member.accountId).map((member) => member.accountId),
      );
      kept.accounts = kept.accounts.filter((account) => !accounts.has(account.id));
      kept.sessions = kept.sessions.filter((session) => !session.accountId || !accounts.has(session.accountId));
      kept.families = kept.families.filter((family) => family.id !== id);
      kept.members = kept.members.filter((member) => member.familyId !== id);
      kept.invites = kept.invites.filter((invite) => invite.familyId !== id);
      kept.sessions = kept.sessions.filter((session) => session.familyId !== id);
      kept.requests = kept.requests.filter((request) => request.familyId !== id);
    });
  }

  addMember(input: NewMember): Promise<MemberRecord> {
    return this.change((kept) => {
      if (!kept.families.some((family) => family.id === input.familyId)) {
        throw new Error("No such family.");
      }
      const seated = kept.members.filter((member) => member.familyId === input.familyId).length;
      const member: MemberRecord = {
        ...input,
        id: newId("m"),
        organiser: input.organiser ?? false,
        accountId: input.accountId ?? null,
        tone: toneFor(seated),
        createdAt: new Date().toISOString(),
      };
      kept.members.push(member);
      return member;
    });
  }

  async members(familyId: string): Promise<MemberRecord[]> {
    return (await this.read()).members
      .filter((member) => member.familyId === familyId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async member(id: string): Promise<MemberRecord | null> {
    return (await this.read()).members.find((member) => member.id === id) ?? null;
  }

  async memberOfAccount(accountId: string): Promise<MemberRecord | null> {
    return (await this.read()).members.find((member) => member.accountId === accountId) ?? null;
  }

  createInvite(input: {
    tokenHash: string;
    familyId: string;
    memberId: string | null;
    kind: InviteRecord["kind"];
    now?: Date;
  }): Promise<InviteRecord> {
    const now = input.now ?? new Date();
    return this.change((kept) => {
      const invite: InviteRecord = {
        tokenHash: input.tokenHash,
        familyId: input.familyId,
        memberId: input.memberId,
        kind: input.kind,
        expiresAt: inviteExpiry(now),
        usedAt: null,
        revokedAt: null,
        createdAt: now.toISOString(),
      };
      kept.invites.push(invite);
      return invite;
    });
  }

  async invite(tokenHash: string): Promise<InviteRecord | null> {
    return (await this.read()).invites.find((invite) => invite.tokenHash === tokenHash) ?? null;
  }

  useInvite(tokenHash: string, now: Date = new Date()): Promise<InviteRecord | null> {
    return this.change((kept) => {
      const invite = kept.invites.find((item) => item.tokenHash === tokenHash) ?? null;
      if (!invite || invite.kind !== "personal" || inviteProblem(invite, now)) return null;
      invite.usedAt = now.toISOString();
      return { ...invite };
    });
  }

  async cancelInvites(familyId: string, memberId: string, now: Date = new Date()): Promise<void> {
    await this.change((kept) => {
      for (const invite of kept.invites) {
        if (invite.familyId === familyId && invite.memberId === memberId && !invite.usedAt && !invite.revokedAt) {
          invite.revokedAt = now.toISOString();
        }
      }
    });
  }

  setPhone(familyId: string, memberId: string, phone: string | undefined): Promise<boolean> {
    return this.change((kept) => {
      const member = kept.members.find((item) => item.id === memberId && item.familyId === familyId);
      if (!member) return false;
      if (phone) member.phone = phone;
      else delete member.phone;
      return true;
    });
  }

  async cancelGroupInvites(familyId: string, now: Date = new Date()): Promise<void> {
    await this.change((kept) => {
      for (const invite of kept.invites) {
        if (invite.familyId === familyId && invite.kind === "group" && !invite.revokedAt) {
          invite.revokedAt = now.toISOString();
        }
      }
    });
  }

  createJoinRequest(input: {
    familyId: string;
    name: string;
    lang?: string;
    tokenHash: string;
    now?: Date;
  }): Promise<JoinRequestRecord> {
    return this.change((kept) => {
      const request: JoinRequestRecord = {
        id: newId("j"),
        familyId: input.familyId,
        name: input.name,
        ...(input.lang ? { lang: input.lang } : {}),
        tokenHash: input.tokenHash,
        createdAt: (input.now ?? new Date()).toISOString(),
        decidedAt: null,
        accepted: null,
      };
      kept.requests.push(request);
      return request;
    });
  }

  async joinRequests(familyId: string): Promise<JoinRequestRecord[]> {
    return (await this.read()).requests
      .filter((request) => request.familyId === familyId && request.decidedAt === null)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async joinRequest(id: string): Promise<JoinRequestRecord | null> {
    return (await this.read()).requests.find((request) => request.id === id) ?? null;
  }

  async joinRequestByToken(tokenHash: string): Promise<JoinRequestRecord | null> {
    const theirs = (await this.read()).requests.filter((request) => request.tokenHash === tokenHash);
    return theirs.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
  }

  decideJoinRequest(id: string, accepted: boolean, now: Date = new Date()): Promise<boolean> {
    return this.change((kept) => {
      const request = kept.requests.find((item) => item.id === id);
      if (!request || request.decidedAt !== null) return false;
      request.decidedAt = now.toISOString();
      request.accepted = accepted;
      return true;
    });
  }

  async invites(familyId: string): Promise<InviteRecord[]> {
    return (await this.read()).invites.filter((invite) => invite.familyId === familyId);
  }

  createSession(input: {
    tokenHash: string;
    familyId: string | null;
    memberId: string | null;
    accountId: string | null;
    device?: string | null;
    now?: Date;
  }): Promise<SessionRecord> {
    const at = (input.now ?? new Date()).toISOString();
    return this.change((kept) => {
      const session: SessionRecord = {
        tokenHash: input.tokenHash,
        familyId: input.familyId,
        memberId: input.memberId,
        accountId: input.accountId,
        device: input.device ?? null,
        createdAt: at,
        lastSeenAt: at,
        revokedAt: null,
      };
      kept.sessions.push(session);
      return session;
    });
  }

  async session(tokenHash: string): Promise<SessionRecord | null> {
    return (await this.read()).sessions.find((session) => session.tokenHash === tokenHash) ?? null;
  }

  async seatSession(tokenHash: string, seat: { familyId: string; memberId: string }): Promise<void> {
    await this.change((kept) => {
      const session = kept.sessions.find((item) => item.tokenHash === tokenHash);
      if (session) Object.assign(session, seat);
    });
  }

  async touchSession(tokenHash: string, now: Date = new Date()): Promise<void> {
    await this.change((kept) => {
      const session = kept.sessions.find((item) => item.tokenHash === tokenHash);
      if (session && !session.revokedAt) session.lastSeenAt = now.toISOString();
    });
  }

  async endSession(tokenHash: string, now: Date = new Date()): Promise<void> {
    await this.change((kept) => {
      const session = kept.sessions.find((item) => item.tokenHash === tokenHash);
      if (session && !session.revokedAt) session.revokedAt = now.toISOString();
    });
  }

  async endSessionsOf(familyId: string, memberId: string, now: Date = new Date()): Promise<void> {
    await this.change((kept) => {
      for (const session of kept.sessions) {
        if (session.familyId === familyId && session.memberId === memberId && !session.revokedAt) {
          session.revokedAt = now.toISOString();
        }
      }
    });
  }

  async sessions(familyId: string): Promise<SessionRecord[]> {
    return (await this.read()).sessions.filter((session) => session.familyId === familyId && !session.revokedAt);
  }
}
