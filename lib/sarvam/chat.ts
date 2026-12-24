/**
 * Sarvam 105B: structured JSON out of free text.
 * Used to turn a call transcript into a message, a call time, prompts and facts,
 * and to write the weekly bulletin script.
 */
import { MODELS, isMock } from "./config";
import { metered, sarvam } from "./client";
import { chatFixture } from "./mock";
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
}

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
  if (isMock()) return chatFixture<T>(request.schemaName);

  const maxTokens = request.maxTokens ?? 2000;
  const estimate = chatCost(
    roughTokens(request.system + request.user),
    maxTokens,
  );

  return metered<T>(
    {
      product: "chat",
      model: MODELS.chat,
      estimate,
      note: request.note ?? request.schemaName,
    },
    async () => {
      const response = await sarvam().chat.completionsV2({
        model: MODELS.chat,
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
            ? "Sarvam 105B returned no content. Its reasoning may have used the whole output budget; raise maxTokens."
            : "Sarvam 105B returned text that is not valid JSON.",
          raw,
        );
      }

      return {
        result: parsed,
        units: inputTokens + outputTokens,
        unit: "tokens",
        credits: chatCost(inputTokens, outputTokens),
      };
    },
  );
}
