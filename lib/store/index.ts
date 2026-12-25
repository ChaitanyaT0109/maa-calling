/**
 * Where a family's words, calls and replies are kept.
 *
 * There are two stores with one shape. With SUPABASE_URL and
 * SUPABASE_SECRET_KEY set, rows live in Postgres and voice clips in a private
 * storage bucket, which is what a hosted copy needs. Without them, everything
 * is a JSON file and a folder of clips under .data, which is enough to run
 * on one machine.
 *
 * Each record belongs to a line (see ./line). What is stored on a line is
 * laid over the sample family in lib/fixtures: new words appear above the
 * sample ones, and each real call moves the week's count and that person's
 * bond. The screens only ever ask for that snapshot.
 */
import path from "node:path";
import { Supabase, supabaseConfig } from "../supabase/rest";
import { FileStore } from "./file";
import type { Store } from "./shared";
import { SupabaseStore } from "./supabase";

export type { CallRecord, Clip, FamilyData, ReplyRecord, Store, WaitingReply } from "./shared";

let shared: Store | undefined;

/** One store for the whole server: Supabase when it is set up, local files otherwise. */
export function getStore(): Store {
  if (!shared) {
    const config = supabaseConfig();
    shared = config
      ? new SupabaseStore(new Supabase(config))
      : new FileStore(process.env.MAA_DATA_DIR ?? path.join(process.cwd(), ".data"));
  }
  return shared;
}
