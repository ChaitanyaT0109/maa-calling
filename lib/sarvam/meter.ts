/**
 * The meter every Sarvam call runs under, wherever the ledger is kept.
 *
 * On one machine the ledger is a file. On a hosted copy there are many
 * servers and no disk to write to, so the ledger is a table in Supabase and
 * every server checks the same totals before it spends anything.
 */
import path from "node:path";
import { Supabase, supabaseConfig } from "../supabase/rest";
import { envNumber } from "./config";
import {
  BudgetError,
  checkBudget,
  FileStore,
  istDay,
  Ledger,
  round,
  stampEntry,
  type LedgerEntry,
  type LedgerLimits,
  type LedgerSummary,
  type Product,
} from "./ledger";

export interface Meter {
  /** Throws a BudgetError before a call that would break a limit. */
  guard(estimatedCredits: number): Promise<void>;
  /** Records what a call really cost. */
  charge(entry: Omit<LedgerEntry, "at" | "day">): Promise<LedgerEntry>;
  summary(): Promise<LedgerSummary>;
  /** Today's entries for one product. The operator's daily minutes are counted from these. */
  today(product: Product): Promise<LedgerEntry[]>;
}

/** The ledger on this machine. */
export class LocalMeter implements Meter {
  constructor(private readonly ledger: Ledger) {}

  async guard(estimatedCredits: number): Promise<void> {
    this.ledger.guard(estimatedCredits);
  }

  async charge(entry: Omit<LedgerEntry, "at" | "day">): Promise<LedgerEntry> {
    return this.ledger.charge(entry);
  }

  async summary(): Promise<LedgerSummary> {
    return this.ledger.summary();
  }

  async today(product: Product): Promise<LedgerEntry[]> {
    return this.ledger.today(product);
  }
}

/** The ledger in Supabase, shared by every server (table and function in supabase/schema.sql). */
export class SupabaseMeter implements Meter {
  /** Set when a charge could not be written down. Nothing more is spent after that. */
  private unrecorded = false;

  constructor(
    private readonly db: Supabase,
    private readonly limits: LedgerLimits,
    private readonly now: () => Date = () => new Date(),
  ) {}

  private async totals(): Promise<{ total: number; today: number }> {
    const rows = await this.db.rpc<{ total: number | string; today: number | string }[]>(
      "ledger_totals",
      { for_day: istDay(this.now()) },
    );
    return { total: Number(rows[0]?.total ?? 0), today: Number(rows[0]?.today ?? 0) };
  }

  /** If the ledger cannot be read, this throws and the call is not made. */
  async guard(estimatedCredits: number): Promise<void> {
    if (this.unrecorded) {
      throw new BudgetError(
        "unrecorded",
        "An earlier charge could not be recorded, so spending is paused on this server.",
      );
    }
    checkBudget(this.limits, await this.totals(), estimatedCredits);
  }

  async charge(entry: Omit<LedgerEntry, "at" | "day">): Promise<LedgerEntry> {
    const full = stampEntry(entry, this.now());
    try {
      await this.db.insert("ledger", {
        at: full.at,
        day: full.day,
        product: full.product,
        model: full.model ?? null,
        units: full.units,
        unit: full.unit,
        credits: full.credits,
        note: full.note ?? null,
      });
    } catch (error) {
      // Spend that is not written down would slip past both limits.
      this.unrecorded = true;
      throw error;
    }
    return full;
  }

  async today(product: Product): Promise<LedgerEntry[]> {
    const day = istDay(this.now());
    const rows = await this.db.select<{ at: string; units: number | string; unit: LedgerEntry["unit"]; credits: number | string; note: string | null }>(
      "ledger",
      `select=at,units,unit,credits,note&day=eq.${day}&product=eq.${product}&order=id.asc&limit=500`,
    );
    return rows.map((row) => ({
      at: row.at,
      day,
      product,
      units: Number(row.units),
      unit: row.unit,
      credits: Number(row.credits),
      ...(row.note ? { note: row.note } : {}),
    }));
  }

  /** Totals are exact. The split by product covers the latest 1,000 entries. */
  async summary(): Promise<LedgerSummary> {
    const [totals, rows] = await Promise.all([
      this.totals(),
      this.db.select<{ product: string; credits: number | string }>(
        "ledger",
        "select=product,credits&order=id.desc&limit=1000",
      ),
    ]);
    const byProduct: Record<string, number> = {};
    for (const row of rows) {
      byProduct[row.product] = round((byProduct[row.product] ?? 0) + Number(row.credits));
    }
    return {
      balance: round(this.limits.startBalance - totals.total),
      spentTotal: round(totals.total),
      spentToday: round(totals.today),
      dailyCap: this.limits.dailyCap,
      floor: this.limits.floor,
      byProduct,
    };
  }
}

/** The limits every ledger enforces, from the environment. */
export function limitsFromEnv(): LedgerLimits {
  return {
    startBalance: envNumber("CREDIT_START_BALANCE", 1076),
    floor: envNumber("CREDIT_FLOOR", 500),
    dailyCap: envNumber("CREDIT_DAILY_CAP", 40),
  };
}

let shared: Meter | undefined;

/** The meter the app uses: Supabase when it is set up, a local file otherwise. */
export function defaultMeter(): Meter {
  if (!shared) {
    const config = supabaseConfig();
    shared = config
      ? new SupabaseMeter(new Supabase(config), limitsFromEnv())
      : new LocalMeter(
          new Ledger(
            new FileStore(path.join(process.cwd(), ".ledger", "ledger.jsonl")),
            limitsFromEnv(),
          ),
        );
  }
  return shared;
}

/** Tests and scripts can swap the shared meter. */
export function setDefaultMeter(meter: Meter | undefined): void {
  shared = meter;
}
