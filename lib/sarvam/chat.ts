/**
 * Sarvam 105B: structured JSON out of free text.
 * Used to turn a call transcript into a message, a call time, prompts and facts,
 * and to write the weekly bulletin script.
 *
 * The same request can be put to a second reader, an open-weight model on
 * Sarvam's Token Factory. It is asked only when 105B's answer could not be
 * used: a different model does not share the first one's bad moment.
 */
import { MODELS, isMock } from "./config";
import { metered, sarvam } from "./client";
import { chatFixture, hasChatFixture } from "./mock";
import { chatCost, roughTokens } from "./prices";

export interface ChatJsonRequest {
  system: string;
  user: string;
  /** Name of the JSON schema, also the key for mock fixtures. */
  schemaName: string;
  schema: Record<string, unknown>;
  /** Output budget. The model's reasoning counts against it, so keep headroom. */
  maxTokens?: number;
  note?: string;
  /** "backup" puts the request to the open-weight model on Token Factory. */
  reader?: "backup";
}

/** The mock fixture a backup reading looks for first: a test can make the two readers differ. */
export const backupFixture = (schemaName: string) => `${schemaName}:backup`;

export class ChatOutputError extends Error {
  constructor(
    message: string,
    public readonly raw: string,
  ) {
    super(message);
    this.name = "ChatOutputError";
  }
}

export async function chatJson<T>(request: ChatJsonRequest): Promise<T> {
  const backup = request.reader === "backup";
  if (isMock()) {
    const own = backupFixture(request.schemaName);
    return chatFixture<T>(backup && hasChatFixture(own) ? own : request.schemaName);
  }

  const model = backup ? MODELS.backupChat : MODELS.chat;
  const name = backup ? "The backup reader" : "Sarvam 105B";
  const maxTokens = request.maxTokens ?? 2000;
  const estimate = chatCost(roughTokens(request.system + request.user), maxTokens, backup);

  return metered<T>(
    {
      product: backup ? "token_factory" : "chat",
      model,
      estimate,
      note: request.note ?? request.schemaName,
    },
    async () => {
      const response = await sarvam().chat.completionsV2({
        model,
        messages: [
          { role: "system", content: request.system },
          { role: "user", content: request.user },
        ],
        max_tokens: maxTokens,
        temperature: 0.2,
        response_format: {
          type: "json_schema",
          json_schema: {
            name: request.schemaName,
            schema: request.schema,
            strict: true,
          },
        },
      });

      const inputTokens = response.usage?.prompt_tokens ?? 0;
      const outputTokens = response.usage?.completion_tokens ?? 0;
      const content = response.choices[0]?.message?.content;
      const raw = typeof content === "string" ? content : "";

      let parsed: T;
      try {
        parsed = JSON.parse(raw) as T;
      } catch {
        throw new ChatOutputError(
          raw === ""
            ? `${name} returned no content. Its reasoning may have used the whole output budget; raise maxTokens.`
            : `${name} returned text that is not valid JSON.`,
          raw,
        );
      }

      return {
        result: parsed,
        units: inputTokens + outputTokens,
        unit: "tokens",
        credits: chatCost(inputTokens, outputTokens, backup),
      };
    },
  );
}
