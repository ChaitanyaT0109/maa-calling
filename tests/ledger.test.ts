import { describe, expect, it } from "vitest";
import {
  BudgetError,
  Ledger,
  MemoryStore,
  istDay,
} from "../lib/sarvam/ledger";
import {
  chatCost,
  sttCost,
  translateCost,
  ttsCost,
  voiceAgentCost,
} from "../lib/sarvam/prices";

const limits = { startBalance: 1076, floor: 500, dailyCap: 40 };

function ledgerAt(iso: string, store = new MemoryStore()) {
  let now = new Date(iso);
  const ledger = new Ledger(store, limits, () => now);
  return {
    ledger,
    setNow: (next: string) => {
      now = new Date(next);
    },
  };
}

describe("prices", () => {
  it("matches the Indus price list", () => {
    expect(chatCost(1_000_000, 0)).toBe(10);
    expect(chatCost(0, 1_000_000)).toBe(25);
    expect(sttCost(60)).toBeCloseTo(0.49);
    expect(sttCost(60, true)).toBeCloseTo(0.59);
    expect(ttsCost(1000)).toBe(2);
    expect(translateCost(500)).toBe(1);
  });

  it("rounds a voice agent call up to whole minutes", () => {
    expect(voiceAgentCost(1)).toBe(3.5);
    expect(voiceAgentCost(60)).toBe(3.5);
    expect(voiceAgentCost(61)).toBe(7);
  });
});

describe("istDay", () => {
  it("rolls over at midnight in India, not in UTC", () => {
    // 18:29 UTC is 23:59 IST; 18:30 UTC is 00:00 IST the next day.
    expect(istDay(new Date("2026-12-25T18:29:00Z"))).toBe("2026-12-25");
    expect(istDay(new Date("2026-12-25T18:30:00Z"))).toBe("2026-12-26");
  });
});

describe("Ledger", () => {
  it("tracks balance and spend by product", () => {
    const { ledger } = ledgerAt("2026-12-25T06:00:00Z");
    ledger.charge({ product: "tts", units: 1000, unit: "chars", credits: 2 });
    ledger.charge({ product: "stt", units: 60, unit: "seconds", credits: 0.49 });
    expect(ledger.spentTotal()).toBeCloseTo(2.49);
    expect(ledger.balance()).toBeCloseTo(1073.51);
    expect(ledger.summary().byProduct).toEqual({ tts: 2, stt: 0.49 });
  });

  it("refuses a call that would pass the daily cap", () => {
    const { ledger } = ledgerAt("2026-12-25T06:00:00Z");
    ledger.charge({ product: "voice_agent", units: 600, unit: "seconds", credits: 35 });
    expect(() => ledger.guard(4)).not.toThrow();
    expect(() => ledger.guard(6)).toThrowError(BudgetError);
    try {
      ledger.guard(6);
    } catch (error) {
      expect((error as BudgetError).reason).toBe("daily_cap");
    }
  });

  it("resets the daily cap at midnight in India", () => {
    const { ledger, setNow } = ledgerAt("2026-12-25T18:00:00Z");
    ledger.charge({ product: "voice_agent", units: 600, unit: "seconds", credits: 39 });
    expect(() => ledger.guard(5)).toThrowError(BudgetError);
    setNow("2026-12-25T18:31:00Z");
    expect(ledger.spentToday()).toBe(0);
    expect(() => ledger.guard(5)).not.toThrow();
  });

  it("never lets the balance fall below the reserve floor", () => {
    const store = new MemoryStore();
    const generous = new Ledger(
      store,
      { startBalance: 1076, floor: 500, dailyCap: 10_000 },
      () => new Date("2026-12-27T06:00:00Z"),
    );
    generous.charge({ product: "voice_agent", units: 1, unit: "runs", credits: 570 });
    expect(generous.balance()).toBe(506);
    expect(() => generous.guard(6)).not.toThrow();
    try {
      generous.guard(7);
      throw new Error("guard should have refused");
    } catch (error) {
      expect(error).toBeInstanceOf(BudgetError);
      expect((error as BudgetError).reason).toBe("floor");
    }
  });
});
