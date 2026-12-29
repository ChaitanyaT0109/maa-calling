/**
 * People in the hosted database. Tables are in supabase/schema.sql; row level
 * security is on with no policies, so only this server, holding the secret
 * key, can read or write them.
 */
import { newId } from "../auth/tokens";
import type { Tone } from "../domain/types";
import type { SpeechLang } from "../i18n/languages";
import { newFamilyLine } from "../store/line";
import { SupabaseError, type Supabase } from "../supabase/rest";
import {
  inviteExpiry,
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

const eq = (value: string) => `eq.${encodeURIComponent(value)}`;
const iso = (at: Date) => encodeURIComponent(at.toISOString());

interface AccountRow {
  id: string;
  google_sub: string | null;
  name: string;
  created_at: string;
}

interface FamilyRow {
  id: string;
  name: string;
  created_by: string | null;
  created_at: string;
}

interface MemberRow {
  id: string;
  family_id: string;
  role: "elder" | "family";
  organiser: boolean;
  account_id: string | null;
  record: {
    name: string;
    nameNative?: string;
    lang: SpeechLang;
    place?: string;
    kin?: string;
    gender?: "male" | "female";
    phone?: string;
    tone: Tone;
  };
  created_at: string;
}

interface InviteRow {
  token_hash: string;
  family_id: string;
  member_id: string | null;
  kind: "personal" | "group";
  expires_at: string;
  used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

interface SessionRow {
  token_hash: string;
  family_id: string | null;
  member_id: string | null;
  account_id: string | null;
  device: string | null;
  created_at: string;
  last_seen_at: string;
  revoked_at: string | null;
}

const account = (row: AccountRow): AccountRecord => ({
  id: row.id,
  googleSub: row.google_sub,
  name: row.name,
  createdAt: row.created_at,
});

const family = (row: FamilyRow): FamilyRecord => ({
  id: row.id,
  name: row.name,
  createdBy: row.created_by,
  createdAt: row.created_at,
});

const member = (row: MemberRow): MemberRecord => ({
  ...row.record,
  id: row.id,
  familyId: row.family_id,
  role: row.role,
  organiser: row.organiser,
  accountId: row.account_id,
  createdAt: row.created_at,
});

const invite = (row: InviteRow): InviteRecord => ({
  tokenHash: row.token_hash,
  familyId: row.family_id,
  memberId: row.member_id,
  kind: row.kind,
  expiresAt: row.expires_at,
  usedAt: row.used_at,
  revokedAt: row.revoked_at,
  createdAt: row.created_at,
});

interface RequestRow {
  id: string;
  family_id: string;
  name: string;
  token_hash: string;
  created_at: string;
  decided_at: string | null;
  accepted: boolean | null;
  /** Came later (see supabase/schema.sql). A table without it still works. */
  lang?: string | null;
}

const request = (row: RequestRow): JoinRequestRecord => ({
  id: row.id,
  familyId: row.family_id,
  name: row.name,
  ...(row.lang ? { lang: row.lang } : {}),
  tokenHash: row.token_hash,
  createdAt: row.created_at,
  decidedAt: row.decided_at,
  accepted: row.accepted,
});

/** True when the database has not been given a newer column yet. */
function olderTable(error: unknown): boolean {
  return error instanceof SupabaseError && /PGRST204|42703/.test(error.message);
}

const session = (row: SessionRow): SessionRecord => ({
  tokenHash: row.token_hash,
  familyId: row.family_id,
  memberId: row.member_id,
  accountId: row.account_id,
  device: row.device,
  createdAt: row.created_at,
  lastSeenAt: row.last_seen_at,
  revokedAt: row.revoked_at,
});

export class SupabasePeople implements People {
  constructor(private readonly db: Supabase) {}

  async createAccount(input: { googleSub: string | null; name: string }): Promise<AccountRecord> {
    const row: AccountRow = {
      id: newId("a"),
      google_sub: input.googleSub,
      name: input.name,
      created_at: new Date().toISOString(),
    };
    await this.db.insert("accounts", { ...row });
    return account(row);
  }

  async accountByGoogle(googleSub: string): Promise<AccountRecord | null> {
    const [row] = await this.db.select<AccountRow>("accounts", `select=*&google_sub=${eq(googleSub)}&limit=1`);
    return row ? account(row) : null;
  }

  async account(id: string): Promise<AccountRecord | null> {
    const [row] = await this.db.select<AccountRow>("accounts", `select=*&id=${eq(id)}&limit=1`);
    return row ? account(row) : null;
  }

  async createFamily(input: { name: string; createdBy: string | null; id?: string }): Promise<FamilyRecord> {
    const row: FamilyRow = {
      id: input.id ?? newFamilyLine(),
      name: input.name,
      created_by: input.createdBy,
      created_at: new Date().toISOString(),
    };
    await this.db.insert("families", { ...row });
    return family(row);
  }

  async family(id: string): Promise<FamilyRecord | null> {
    const [row] = await this.db.select<FamilyRow>("families", `select=*&id=${eq(id)}&limit=1`);
    return row ? family(row) : null;
  }

  async deleteFamily(id: string): Promise<void> {
    // The accounts its people signed in with are noted first: once the family is gone, nothing says whose they were.
    const seated = await this.db.select<{ account_id: string | null }>(
      "members",
      `select=account_id&family_id=${eq(id)}&account_id=not.is.null`,
    );
    // People, links and signed-in devices go with it: each table refers to the family.
    await this.db.remove("families", `id=${eq(id)}`);
    const accounts = [...new Set(seated.map((row) => row.account_id).filter((value): value is string => !!value))];
    if (accounts.length > 0) {
      await this.db.remove("accounts", `id=in.(${accounts.map((account) => `"${encodeURIComponent(account)}"`).join(",")})`);
    }
  }

  async addMember(input: NewMember): Promise<MemberRecord> {
    const seated = await this.db.select<{ id: string }>("members", `select=id&family_id=${eq(input.familyId)}`);
    const row: MemberRow = {
      id: newId("m"),
      family_id: input.familyId,
      role: input.role,
      organiser: input.organiser ?? false,
      account_id: input.accountId ?? null,
      record: {
        name: input.name,
        nameNative: input.nameNative,
        lang: input.lang,
        place: input.place,
        kin: input.kin,
        gender: input.gender,
        phone: input.phone,
        tone: toneFor(seated.length),
      },
      created_at: new Date().toISOString(),
    };
    await this.db.insert("members", { ...row });
    return member(row);
  }

  async members(familyId: string): Promise<MemberRecord[]> {
    const rows = await this.db.select<MemberRow>(
      "members",
      `select=*&family_id=${eq(familyId)}&order=created_at.asc`,
    );
    return rows.map(member);
  }

  async member(id: string): Promise<MemberRecord | null> {
    const [row] = await this.db.select<MemberRow>("members", `select=*&id=${eq(id)}&limit=1`);
    return row ? member(row) : null;
  }

  async memberOfAccount(accountId: string): Promise<MemberRecord | null> {
    const [row] = await this.db.select<MemberRow>(
      "members",
      `select=*&account_id=${eq(accountId)}&order=created_at.asc&limit=1`,
    );
    return row ? member(row) : null;
  }

  async createInvite(input: {
    tokenHash: string;
    familyId: string;
    memberId: string | null;
    kind: InviteRecord["kind"];
    now?: Date;
  }): Promise<InviteRecord> {
    const now = input.now ?? new Date();
    const row: InviteRow = {
      token_hash: input.tokenHash,
      family_id: input.familyId,
      member_id: input.memberId,
      kind: input.kind,
      expires_at: inviteExpiry(now),
      used_at: null,
      revoked_at: null,
      created_at: now.toISOString(),
    };
    await this.db.insert("invites", { ...row });
    return invite(row);
  }

  async invite(tokenHash: string): Promise<InviteRecord | null> {
    const [row] = await this.db.select<InviteRow>("invites", `select=*&token_hash=${eq(tokenHash)}&limit=1`);
    return row ? invite(row) : null;
  }

  async useInvite(tokenHash: string, now: Date = new Date()): Promise<InviteRecord | null> {
    // One statement decides it: only a link that is still unused, not
    // cancelled and not run out is changed, and only that one comes back.
    const [row] = await this.db.change<InviteRow>(
      "invites",
      `token_hash=${eq(tokenHash)}&kind=eq.personal&used_at=is.null&revoked_at=is.null&expires_at=gt.${iso(now)}`,
      { used_at: now.toISOString() },
    );
    return row ? invite(row) : null;
  }

  async cancelInvites(familyId: string, memberId: string, now: Date = new Date()): Promise<void> {
    await this.db.update(
      "invites",
      `family_id=${eq(familyId)}&member_id=${eq(memberId)}&used_at=is.null&revoked_at=is.null`,
      { revoked_at: now.toISOString() },
    );
  }

  async setPhone(familyId: string, memberId: string, phone: string | undefined): Promise<boolean> {
    const [row] = await this.db.select<MemberRow>(
      "members",
      `select=*&id=${eq(memberId)}&family_id=${eq(familyId)}&limit=1`,
    );
    if (!row) return false;
    const record = { ...row.record };
    if (phone) record.phone = phone;
    else delete record.phone;
    await this.db.update("members", `id=${eq(memberId)}&family_id=${eq(familyId)}`, { record });
    return true;
  }

  async cancelGroupInvites(familyId: string, now: Date = new Date()): Promise<void> {
    await this.db.update("invites", `family_id=${eq(familyId)}&kind=eq.group&revoked_at=is.null`, {
      revoked_at: now.toISOString(),
    });
  }

  async createJoinRequest(input: {
    familyId: string;
    name: string;
    lang?: string;
    tokenHash: string;
    now?: Date;
  }): Promise<JoinRequestRecord> {
    const row: RequestRow = {
      id: newId("j"),
      family_id: input.familyId,
      name: input.name,
      token_hash: input.tokenHash,
      created_at: (input.now ?? new Date()).toISOString(),
      decided_at: null,
      accepted: null,
    };
    if (!input.lang) {
      await this.db.insert("join_requests", { ...row });
      return request(row);
    }
    try {
      await this.db.insert("join_requests", { ...row, lang: input.lang });
      return request({ ...row, lang: input.lang });
    } catch (error) {
      if (!olderTable(error)) throw error;
      // The request matters more than the language it was made in.
      await this.db.insert("join_requests", { ...row });
      return request(row);
    }
  }

  async joinRequests(familyId: string): Promise<JoinRequestRecord[]> {
    const rows = await this.db.select<RequestRow>(
      "join_requests",
      `select=*&family_id=${eq(familyId)}&decided_at=is.null&order=created_at.asc`,
    );
    return rows.map(request);
  }

  async joinRequest(id: string): Promise<JoinRequestRecord | null> {
    const [row] = await this.db.select<RequestRow>("join_requests", `select=*&id=${eq(id)}&limit=1`);
    return row ? request(row) : null;
  }

  async joinRequestByToken(tokenHash: string): Promise<JoinRequestRecord | null> {
    const [row] = await this.db.select<RequestRow>(
      "join_requests",
      `select=*&token_hash=${eq(tokenHash)}&order=created_at.desc&limit=1`,
    );
    return row ? request(row) : null;
  }

  async decideJoinRequest(id: string, accepted: boolean, now: Date = new Date()): Promise<boolean> {
    // One statement decides it: only a request still waiting is changed.
    const rows = await this.db.change<RequestRow>("join_requests", `id=${eq(id)}&decided_at=is.null`, {
      decided_at: now.toISOString(),
      accepted,
    });
    return rows.length === 1;
  }

  async invites(familyId: string): Promise<InviteRecord[]> {
    const rows = await this.db.select<InviteRow>("invites", `select=*&family_id=${eq(familyId)}&order=created_at.desc`);
    return rows.map(invite);
  }

  async createSession(input: {
    tokenHash: string;
    familyId: string | null;
    memberId: string | null;
    accountId: string | null;
    device?: string | null;
    now?: Date;
  }): Promise<SessionRecord> {
    const at = (input.now ?? new Date()).toISOString();
    const row: SessionRow = {
      token_hash: input.tokenHash,
      family_id: input.familyId,
      member_id: input.memberId,
      account_id: input.accountId,
      device: input.device ?? null,
      created_at: at,
      last_seen_at: at,
      revoked_at: null,
    };
    await this.db.insert("sessions", { ...row });
    return session(row);
  }

  async session(tokenHash: string): Promise<SessionRecord | null> {
    const [row] = await this.db.select<SessionRow>("sessions", `select=*&token_hash=${eq(tokenHash)}&limit=1`);
    return row ? session(row) : null;
  }

  async seatSession(tokenHash: string, seat: { familyId: string; memberId: string }): Promise<void> {
    await this.db.update("sessions", `token_hash=${eq(tokenHash)}`, {
      family_id: seat.familyId,
      member_id: seat.memberId,
    });
  }

  async touchSession(tokenHash: string, now: Date = new Date()): Promise<void> {
    await this.db.update("sessions", `token_hash=${eq(tokenHash)}&revoked_at=is.null`, {
      last_seen_at: now.toISOString(),
    });
  }

  async endSession(tokenHash: string, now: Date = new Date()): Promise<void> {
    await this.db.update("sessions", `token_hash=${eq(tokenHash)}&revoked_at=is.null`, {
      revoked_at: now.toISOString(),
    });
  }

  async endSessionsOf(familyId: string, memberId: string, now: Date = new Date()): Promise<void> {
    await this.db.update(
      "sessions",
      `family_id=${eq(familyId)}&member_id=${eq(memberId)}&revoked_at=is.null`,
      { revoked_at: now.toISOString() },
    );
  }

  async sessions(familyId: string): Promise<SessionRecord[]> {
    const rows = await this.db.select<SessionRow>(
      "sessions",
      `select=*&family_id=${eq(familyId)}&revoked_at=is.null&order=created_at.asc`,
    );
    return rows.map(session);
  }
}
