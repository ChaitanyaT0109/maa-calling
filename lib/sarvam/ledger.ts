/**
 * Credit ledger. Every Sarvam call passes through it.
 *
 * Two limits are enforced before a call is allowed:
 *   1. a daily cap, so one bad loop cannot burn a day's budget, and
 *   2. a hard floor, so the balance never drops below the reserve.
 *
 * The ledger estimates spend from published prices. The Indus Usage page
 * stays the source of truth and is compared with this log every evening.
 */
import fs from "node:fs";
import path from "node:path";
import { envNumber } from "./config";

export type Product =
  | "chat"
  | "decisions"
  | "stt"
  | "dictate"
  | "translate"
  | "tts"
  | "voice_agent";

export type Unit = "tokens" | "seconds" | "chars" | "runs";

export interface LedgerEntry {
  /** ISO timestamp. */
  at: string;
  /** Calendar day in India (YYYY-MM-DD); the daily cap resets at midnight IST. */
  day: string;
  product: Product;
  model?: string;
  units: number;
  unit: Unit;
  credits: number;
  note?: string;
}

export interface LedgerLimits {
  startBalance: number;
  floor: number;
  dailyCap: number;
}

export interface LedgerStore {
  all(): LedgerEntry[];
  append(entry: LedgerEntry): void;
}

export class MemoryStore implements LedgerStore {
  private entries: LedgerEntry[] = [];
  all(): LedgerEntry[] {
    return [...this.entries];
  }
  append(entry: LedgerEntry): void {
    this.entries.push(entry);
  }
}

/** Append-only JSON Lines file, one entry per line. */
export class FileStore implements LedgerStore {
  constructor(private readonly file: string) {}

  all(): LedgerEntry[] {
    if (!fs.existsSync(this.file)) return [];
    return fs
      .readFileSync(this.file, "utf8")
      .split("\n")
      .filter((line) => line.trim() !== "")
      .map((line) => JSON.parse(line) as LedgerEntry);
  }

  append(entry: LedgerEntry): void {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.appendFileSync(this.file, JSON.stringify(entry) + "\n", "utf8");
  }
}

export class BudgetError extends Error {
  constructor(
    public readonly reason: "daily_cap" | "floor",
    message: string,
  ) {
    super(message);
    this.name = "BudgetError";
  }
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** The calendar day in India for a moment in time. India has no daylight saving. */
export function istDay(date: Date): string {
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

function round(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

export class Ledger {
  constructor(
    private readonly store: LedgerStore,
    private readonly limits: LedgerLimits,
    private readonly now: () => Date = () => new Date(),
  ) {}

  spentTotal(): number {
    return round(this.store.all().reduce((sum, e) => sum + e.credits, 0));
  }

  spentOn(day: string): number {
    return round(
      this.store
        .all()
        .filter((e) => e.day === day)
        .reduce((sum, e) => sum + e.credits, 0),
    );
  }

  spentToday(): number {
    return this.spentOn(istDay(this.now()));
  }

  balance(): number {
    return round(this.limits.startBalance - this.spentTotal());
  }

  /** Throws before a call that would break the daily cap or dip into the reserve. */
  guard(estimatedCredits: number): void {
    const today = this.spentToday();
    if (today + estimatedCredits > this.limits.dailyCap) {
      throw new BudgetError(
        "daily_cap",
        `Daily cap reached: ${today} spent today, this call needs about ${round(estimatedCredits)}, cap is ${this.limits.dailyCap}. Raise CREDIT_DAILY_CAP to continue.`,
      );
    }
    const after = this.balance() - estimatedCredits;
    if (after < this.limits.floor) {
      throw new BudgetError(
        "floor",
        `Reserve protected: balance would fall to ${round(after)}, below the floor of ${this.limits.floor}. Lower CREDIT_FLOOR only if you mean to use the reserve.`,
      );
    }
  }

  charge(entry: Omit<LedgerEntry, "at" | "day">): LedgerEntry {
    const now = this.now();
    const full: LedgerEntry = {
      ...entry,
      credits: round(entry.credits),
      at: now.toISOString(),
      day: istDay(now),
    };
    this.store.append(full);
    return full;
  }

  summary(): {
    balance: number;
    spentTotal: number;
    spentToday: number;
    dailyCap: number;
    floor: number;
    byProduct: Record<string, number>;
  } {
    const byProduct: Record<string, number> = {};
    for (const e of this.store.all()) {
      byProduct[e.product] = round((byProduct[e.product] ?? 0) + e.credits);
    }
    return {
      balance: this.balance(),
      spentTotal: this.spentTotal(),
      spentToday: this.spentToday(),
      dailyCap: this.limits.dailyCap,
      floor: this.limits.floor,
      byProduct,
    };
  }
}

let shared: Ledger | undefined;

/** The ledger the app uses, configured from the environment. */
export function defaultLedger(): Ledger {
  if (!shared) {
    shared = new Ledger(
      new FileStore(path.join(process.cwd(), ".ledger", "ledger.jsonl")),
      {
        startBalance: envNumber("CREDIT_START_BALANCE", 1076),
        floor: envNumber("CREDIT_FLOOR", 500),
        dailyCap: envNumber("CREDIT_DAILY_CAP", 40),
      },
    );
  }
  return shared;
}

/** Tests and scripts can swap the shared ledger. */
export function setDefaultLedger(ledger: Ledger | undefined): void {
  shared = ledger;
}
