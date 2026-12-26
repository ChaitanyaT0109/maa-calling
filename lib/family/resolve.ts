/**
 * The family a request is about: the asker's own, or the made-up one that
 * every visitor can try.
 *
 * The screens were built on the sample family in lib/fixtures. A real family
 * is given to them in the same shape, so one set of screens serves both.
 */
import type { Who } from "../auth/who";
import type { Bond, FamilySnapshot, Member } from "../domain/types";
import { elders as sampleElders, family as sample } from "../fixtures/family";
import { getPeople } from "../people";
import type { MemberRecord } from "../people/shared";
import { toMember } from "./member";

export interface FamilyView {
  /** True for the made-up family. */
  sample: boolean;
  /** The one the family pages are for: the asker, or the organiser when an elder is asking. */
  you: Member;
  /** Everyone else. */
  members: Member[];
  elders: Member[];
  /** What stored words and calls are laid over. */
  base: FamilySnapshot;
  byId(id: string): Member | undefined;
}

/** A bond that has no call behind it yet. */
export const NEVER_CALLED = -1;

const SAMPLE: FamilyView = {
  sample: true,
  you: sample.you,
  members: sample.members,
  elders: sampleElders,
  base: sample,
  byId: (id) => (id === sample.you.id ? sample.you : sample.members.find((member) => member.id === id)),
};

/** A real family as the screens read it. `askerId` is whose device this is. */
export function viewOf(records: MemberRecord[], askerId: string): FamilyView {
  const asker = records.find((record) => record.id === askerId);
  const organiser = records.find((record) => record.organiser) ?? records.find((record) => record.role === "family");
  // An elder's screen speaks of the one who set the family up ("Karthik will hear it").
  const youRecord = asker && asker.role === "family" ? asker : (organiser ?? asker ?? records[0]);
  const you = toMember(youRecord);
  const members = records.filter((record) => record.id !== youRecord.id).map(toMember);
  const elders = members.filter((member) => member.role === "elder");
  const bonds: Bond[] = elders.map((elder) => ({ memberId: elder.id, daysSince: NEVER_CALLED, callsThisMonth: 0 }));
  return {
    sample: false,
    you,
    members,
    elders,
    base: {
      you,
      members,
      words: [],
      bonds,
      booked: [],
      bulletin: sample.bulletin,
      week: { realCalls: 0, minutesTogether: 0, streakWeeks: 0 },
      calls: [],
      replies: [],
      slips: [],
      keptInARow: 0,
      needs: [],
    },
    byId: (id) => (id === you.id ? you : members.find((member) => member.id === id)),
  };
}

export async function familyFor(who: Who): Promise<FamilyView> {
  if (who.kind !== "member") return SAMPLE;
  return viewOf(await getPeople().members(who.family.id), who.member.id);
}
