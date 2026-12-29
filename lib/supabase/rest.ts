/**
 * The smallest Supabase client that does the job: plain fetch against the
 * database API (PostgREST) and the storage API, with the server's secret key.
 *
 * Server only. The key never reaches a browser, and Row Level Security keeps
 * every table closed to the publishable key (see supabase/schema.sql).
 */
import { env } from "../sarvam/config";

export interface SupabaseConfig {
  url: string;
  key: string;
}

/**
 * The project to talk to, or undefined when none is set up, in which case
 * the app keeps its data in local files. MAA_STORE=file forces local files.
 */
export function supabaseConfig(): SupabaseConfig | undefined {
  if (env("MAA_STORE") === "file") return undefined;
  const url = env("SUPABASE_URL");
  const key = env("SUPABASE_SECRET_KEY");
  if (!url || !key) return undefined;
  return { url: url.replace(/\/+$/, ""), key };
}

export class SupabaseError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "SupabaseError";
  }
}

/** How many files one listing asks for, and how many one delete names. */
const LIST_PAGE = 1000;
const REMOVE_BATCH = 100;

export class Supabase {
  constructor(
    private readonly config: SupabaseConfig,
    private readonly send: typeof fetch = fetch,
  ) {}

  private headers(extra: Record<string, string> = {}): Record<string, string> {
    return {
      apikey: this.config.key,
      authorization: `Bearer ${this.config.key}`,
      ...extra,
    };
  }

  private async problem(response: Response, doing: string): Promise<SupabaseError> {
    const body = await response.text().catch(() => "");
    return new SupabaseError(
      response.status,
      `Supabase could not ${doing} (${response.status}): ${body.slice(0, 300)}`,
    );
  }

  /** Rows from a table. `query` is a PostgREST query, such as "line=eq.abc&order=at.desc". */
  async select<T>(table: string, query: string): Promise<T[]> {
    const response = await this.send(`${this.config.url}/rest/v1/${table}?${query}`, {
      headers: this.headers(),
      cache: "no-store",
    });
    if (!response.ok) throw await this.problem(response, `read ${table}`);
    return (await response.json()) as T[];
  }

  async insert(table: string, row: Record<string, unknown>): Promise<void> {
    const response = await this.send(`${this.config.url}/rest/v1/${table}`, {
      method: "POST",
      headers: this.headers({ "content-type": "application/json", prefer: "return=minimal" }),
      body: JSON.stringify(row),
      cache: "no-store",
    });
    if (!response.ok) throw await this.problem(response, `write to ${table}`);
  }

  /** Changes the rows a PostgREST query selects, such as "id=eq.abc&line=eq.xyz". */
  async update(table: string, query: string, patch: Record<string, unknown>): Promise<void> {
    const response = await this.send(`${this.config.url}/rest/v1/${table}?${query}`, {
      method: "PATCH",
      headers: this.headers({ "content-type": "application/json", prefer: "return=minimal" }),
      body: JSON.stringify(patch),
      cache: "no-store",
    });
    if (!response.ok) throw await this.problem(response, `change ${table}`);
  }

  /**
   * Changes rows and returns them as they are afterwards. The count that
   * comes back is how a caller knows it was the one that made the change,
   * which is what makes a link work only once.
   */
  async change<T>(table: string, query: string, patch: Record<string, unknown>): Promise<T[]> {
    const response = await this.send(`${this.config.url}/rest/v1/${table}?${query}`, {
      method: "PATCH",
      headers: this.headers({ "content-type": "application/json", prefer: "return=representation" }),
      body: JSON.stringify(patch),
      cache: "no-store",
    });
    if (!response.ok) throw await this.problem(response, `change ${table}`);
    return (await response.json()) as T[];
  }

  /** Deletes the rows a PostgREST query selects. A query is required: this never empties a table. */
  async remove(table: string, query: string): Promise<void> {
    if (!query.includes("=")) throw new Error("Refusing to delete without a filter.");
    const response = await this.send(`${this.config.url}/rest/v1/${table}?${query}`, {
      method: "DELETE",
      headers: this.headers({ prefer: "return=minimal" }),
      cache: "no-store",
    });
    if (!response.ok) throw await this.problem(response, `delete from ${table}`);
  }

  /** Calls a database function and returns what it returned. */
  async rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
    const response = await this.send(`${this.config.url}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: this.headers({ "content-type": "application/json" }),
      body: JSON.stringify(args),
      cache: "no-store",
    });
    if (!response.ok) throw await this.problem(response, `run ${name}`);
    return (await response.json()) as T;
  }

  /** Puts a file in a storage bucket, replacing one already at that path. */
  async upload(bucket: string, path: string, data: Uint8Array, type: string): Promise<void> {
    const response = await this.send(`${this.config.url}/storage/v1/object/${bucket}/${path}`, {
      method: "POST",
      headers: this.headers({ "content-type": type, "x-upsert": "true" }),
      body: new Uint8Array(data),
      cache: "no-store",
    });
    if (!response.ok) throw await this.problem(response, `store ${path}`);
  }

  /**
   * A link to one file in a private bucket that works for a short time and
   * needs no key. The browser fetches the file straight from storage, which
   * also lets it ask for part of a clip, as phones do when they play audio.
   * Null when there is no file at that path.
   */
  async sign(bucket: string, path: string, seconds: number): Promise<string | null> {
    const response = await this.send(`${this.config.url}/storage/v1/object/sign/${bucket}/${path}`, {
      method: "POST",
      headers: this.headers({ "content-type": "application/json" }),
      body: JSON.stringify({ expiresIn: seconds }),
      cache: "no-store",
    });
    if (response.status === 400 || response.status === 404) return null;
    if (!response.ok) throw await this.problem(response, `sign ${path}`);
    const { signedURL } = (await response.json()) as { signedURL: string };
    return `${this.config.url}/storage/v1${signedURL}`;
  }

  /**
   * The paths of the files directly inside one folder of a bucket. A folder
   * inside it is not followed: ask for that folder by its own name.
   */
  async list(bucket: string, folder: string): Promise<string[]> {
    const prefix = folder.replace(/\/+$/, "");
    const paths: string[] = [];
    for (let offset = 0; ; offset += LIST_PAGE) {
      const response = await this.send(`${this.config.url}/storage/v1/object/list/${bucket}`, {
        method: "POST",
        headers: this.headers({ "content-type": "application/json" }),
        body: JSON.stringify({ prefix, limit: LIST_PAGE, offset, sortBy: { column: "name", order: "asc" } }),
        cache: "no-store",
      });
      if (!response.ok) throw await this.problem(response, `list ${prefix}`);
      const entries = (await response.json()) as { name: string; id: string | null }[];
      // A folder comes back with no id of its own.
      for (const entry of entries) if (entry.id) paths.push(`${prefix}/${entry.name}`);
      if (entries.length < LIST_PAGE) return paths;
    }
  }

  /** Deletes files from a bucket by their full paths. A path with no file at it is passed over. */
  async removeFiles(bucket: string, paths: string[]): Promise<void> {
    for (let from = 0; from < paths.length; from += REMOVE_BATCH) {
      const response = await this.send(`${this.config.url}/storage/v1/object/${bucket}`, {
        method: "DELETE",
        headers: this.headers({ "content-type": "application/json" }),
        body: JSON.stringify({ prefixes: paths.slice(from, from + REMOVE_BATCH) }),
        cache: "no-store",
      });
      if (!response.ok) throw await this.problem(response, "delete files");
    }
  }
}
