/**
 * How many papers a line has shown today, counted from the ledger, where
 * every page read is written down with a hash of the line.
 */
import { lineMark } from "../operator/budget";
import type { Meter } from "../sarvam/meter";

const NOTE = "paper";

export const paperNote = (line: string) => `${NOTE}|${lineMark(line)}`;

export async function papersToday(meter: Meter, line: string): Promise<number> {
  const note = paperNote(line);
  return (await meter.today("doc_ai")).filter((entry) => entry.note === note).length;
}
