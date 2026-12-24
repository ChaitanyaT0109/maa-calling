/**
 * Sarvam Prism: typed questions about one input, answered with a calibrated
 * probability for every option. Nothing is generated, so nothing needs parsing.
 * The app's rules act on these probabilities; see lib/rules/urgency.ts.
 */
import type { SarvamAI } from "sarvamai";
import { MODELS, isMock } from "./config";
import { metered, sarvam } from "./client";
import { decisionsCost, roughTokens } from "./prices";

export type Question = SarvamAI.SystemOneQuestion;
export type Answer = SarvamAI.SystemOneAnswer;

export async function decide<K extends string>(
  state: string,
  questions: Record<K, Question>,
  note?: string,
): Promise<Record<K, Answer>> {
  if (isMock()) return mockAnswers(questions);

  const questionCount = Object.keys(questions).length;
  const estimate = decisionsCost(
    (roughTokens(state) + 200) * Math.max(questionCount, 1),
  );

  return metered<Record<K, Answer>>(
    { product: "decisions", model: MODELS.decisions, estimate, note },
    async () => {
      const response = await sarvam().decisions.create({
        model: MODELS.decisions,
        state,
        questions,
      });
      const inputTokens = response.usage.input_tokens;
      return {
        result: response.answers as Record<K, Answer>,
        units: inputTokens,
        unit: "tokens",
        credits: decisionsCost(inputTokens),
      };
    },
  );
}

/** Neutral, deterministic answers so mock runs never look urgent by accident. */
function mockAnswers<K extends string>(
  questions: Record<K, Question>,
): Record<K, Answer> {
  const answers = {} as Record<K, Answer>;
  for (const key of Object.keys(questions) as K[]) {
    const question = questions[key];
    if (question.type === "noul") {
      answers[key] = { type: "noul", noul: 0.05 };
    } else if (question.type === "choice") {
      const options = Object.keys(question.criteria);
      const probabilities = Object.fromEntries(
        options.map((option, i) => [option, i === 0 ? 0.9 : 0.1 / Math.max(options.length - 1, 1)]),
      );
      answers[key] = {
        type: "choice",
        choice: options[0] ?? "",
        confidence: 0.9,
        probabilities,
      };
    } else {
      const levels = question.criteria;
      const middle = Math.floor(levels.length / 2);
      answers[key] = {
        type: "score",
        score: middle,
        confidence: 0.9,
        legend: Object.fromEntries(levels.map((level, i) => [String(i), level])),
        probabilities: Object.fromEntries(
          levels.map((_, i) => [String(i), i === middle ? 0.9 : 0.1 / Math.max(levels.length - 1, 1)]),
        ),
      };
    }
  }
  return answers;
}
