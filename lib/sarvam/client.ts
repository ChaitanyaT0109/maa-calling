/**
 * Shared Sarvam SDK client and the wrapper that meters every call.
 */
import { SarvamAIClient } from "sarvamai";
import { apiKey, isMock } from "./config";
import type { Product, Unit } from "./ledger";
import { defaultMeter } from "./meter";

let client: SarvamAIClient | undefined;

export function sarvam(): SarvamAIClient {
  if (!client) {
    client = new SarvamAIClient({ apiSubscriptionKey: apiKey() });
  }
  return client;
}

export interface Metered<T> {
  result: T;
  units: number;
  unit: Unit;
  credits: number;
}

/**
 * Runs one Sarvam call under the ledger.
 * The estimate is checked against the daily cap and the reserve floor first,
 * then the real usage is recorded. Mock mode skips both and costs nothing.
 */
export async function metered<T>(
  call: { product: Product; model?: string; estimate: number; note?: string },
  run: () => Promise<Metered<T>>,
): Promise<T> {
  if (isMock()) {
    return (await run()).result;
  }
  const meter = defaultMeter();
  await meter.guard(call.estimate);
  const outcome = await run();
  await meter.charge({
    product: call.product,
    model: call.model,
    units: outcome.units,
    unit: outcome.unit,
    credits: outcome.credits,
    note: call.note,
  });
  return outcome.result;
}
