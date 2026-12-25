/**
 * Fixtures for mock mode (SARVAM_MOCK=1).
 * The UI, the rules and the pipeline can all be built and tested against these
 * without an API key and without spending a credit.
 */

const chatFixtures = new Map<string, unknown>();

/** Register the JSON a mocked chat call should return for a schema name. */
export function setChatFixture(schemaName: string, value: unknown): void {
  chatFixtures.set(schemaName, value);
}

export function hasChatFixture(schemaName: string): boolean {
  return chatFixtures.has(schemaName);
}

export function chatFixture<T>(schemaName: string): T {
  if (!chatFixtures.has(schemaName)) {
    throw new Error(
      `No mock fixture registered for chat schema "${schemaName}". Call setChatFixture first.`,
    );
  }
  return chatFixtures.get(schemaName) as T;
}

export function clearFixtures(): void {
  chatFixtures.clear();
}

/** A stand-in translation that is obviously fake and keeps the input visible. */
export function mockTranslation(text: string, to: string): string {
  return `[${to}] ${text}`;
}

export const MOCK_TRANSCRIPT = "నాన్నా, ఆదివారం సాయంత్రం ఫోన్ చెయ్యి.";

/** A valid, silent, 0.1 second mono WAV file. */
export function silentWav(): Buffer {
  const sampleRate = 8000;
  const samples = 800;
  const dataBytes = samples * 2;
  const buffer = Buffer.alloc(44 + dataBytes);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataBytes, 40);
  return buffer;
}
