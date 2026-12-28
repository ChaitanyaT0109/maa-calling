/**
 * Credit ledger. Every Sarvam call passes through it.
 *
 * Two limits are enforced before a call is allowed:
 *   1. a daily cap, so one bad loop cannot burn a day's budget, and
 *   2. a hard floor, so the balance never drops below the reserve.
 *
 * The ledger estimates spend from published prices. The Indus Usage page
 * stays the source of truth and is compared with this log every evening.
 *
 * This file holds the rules and the ledger kept on one machine. The app
 * reaches whichever ledger is in use through the meter in ./meter.
 */
import fs from "node:fs";
import path from "node:path";

export type Product =
  | "chat"
  | "token_factory"
  | "decisions"
  | "stt"
  | "dictate"
  | "translate"
  | "tts"
  | "voice_agent"
  | "doc_ai";

export type Unit = "tokens" | "seconds" | "chars" | "runs" | "pages";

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
    public readonly reason: "daily_cap" | "floor" | "unrecorded",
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

export function round(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

export interface LedgerSummary {
  balance: number;
  spentTotal: number;
  spentToday: number;
  dailyCap: number;
  floor: number;
  byProduct: Record<string, number>;
}

/** Throws if a call of this size would break the daily cap or dip into the reserve. */
export function checkBudget(
  limits: LedgerLimits,
  spent: { total: number; today: number },
  estimatedCredits: number,
): void {
  if (spent.today + estimatedCredits > limits.dailyCap) {
    throw new BudgetError(
      "daily_cap",
      `Daily cap reached: ${round(spent.today)} spent today, this call needs about ${round(estimatedCredits)}, cap is ${limits.dailyCap}. Raise CREDIT_DAILY_CAP to continue.`,
    );
  }
  const after = limits.startBalance - spent.total - estimatedCredits;
  if (after < limits.floor) {
    throw new BudgetError(
      "floor",
      `Reserve protected: balance would fall to ${round(after)}, below the floor of ${limits.floor}. Lower CREDIT_FLOOR only if you mean to use the reserve.`,
    );
  }
}

/** A charge with its time and its day in India filled in. */
export function stampEntry(entry: Omit<LedgerEntry, "at" | "day">, now: Date): LedgerEntry {
  return {
    ...entry,
    credits: round(entry.credits),
    at: now.toISOString(),
    day: istDay(now),
  };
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

  /** Today's entries for one product, oldest first. */
  today(product: Product): LedgerEntry[] {
    const day = istDay(this.now());
    return this.store.all().filter((entry) => entry.day === day && entry.product === product);
  }

  balance(): number {
    return round(this.limits.startBalance - this.spentTotal());
  }

  /** Throws before a call that would break the daily cap or dip into the reserve. */
  guard(estimatedCredits: number): void {
    checkBudget(
      this.limits,
      { total: this.spentTotal(), today: this.spentToday() },
      estimatedCredits,
    );
  }

  charge(entry: Omit<LedgerEntry, "at" | "day">): LedgerEntry {
    const full = stampEntry(entry, this.now());
    this.store.append(full);
    return full;
  }

  summary(): LedgerSummary {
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
