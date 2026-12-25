/**
 * Where families, their people, invite links and signed-in devices are kept:
 * Supabase when it is set up, local files otherwise. See ./shared for the shape.
 */
import path from "node:path";
import { Supabase, supabaseConfig } from "../supabase/rest";
import { FilePeople } from "./file";
import type { People } from "./shared";
import { SupabasePeople } from "./supabase";

export type {
  AccountRecord,
  FamilyRecord,
  InviteRecord,
  MemberRecord,
  NewMember,
  People,
  SessionRecord,
} from "./shared";

let shared: People | undefined;

export function getPeople(): People {
  if (!shared) {
    const config = supabaseConfig();
    shared = config
      ? new SupabasePeople(new Supabase(config))
      : new FilePeople(process.env.MAA_DATA_DIR ?? path.join(process.cwd(), ".data"));
  }
  return shared;
}
