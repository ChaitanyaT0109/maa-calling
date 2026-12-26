/**
 * A line to the operator.
 *
 *   GET  what Sarvam's browser SDK asks for before a talk: a signed address,
 *        good for one connection and a short time. The SDK is pointed here
 *        and not at Sarvam, so the key that may start a talk never reaches
 *        a browser. Which agent it is comes from this server's settings;
 *        whatever ids the browser sends in the path are ignored.
 *
 * Before a line is given out the day's minutes are checked, and the talk is
 * written in the ledger at its full length. After that the talk runs between
 * her browser and Sarvam, and ends by itself at the agent's own limit.
 */
import { openLineFor, sameOrigin, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { countTalk, mayTalk } from "@/lib/operator/budget";
import { SARVAM_AGENT_BASE, operatorConfig, operatorMode, operatorRules } from "@/lib/operator/config";
import { BudgetError } from "@/lib/sarvam/ledger";
import { defaultMeter } from "@/lib/sarvam/meter";
import { voiceAgentCost } from "@/lib/sarvam/prices";

const refuse = (status: number, error: string) =>
  Response.json({ error }, { status, headers: { "cache-control": "no-store" } });

/** Sarvam's answer: a signed address and the talk's reference. Null if it would not give one. */
async function askSarvam(ask: URL, key: string): Promise<{ url: string; reference_id: string } | null> {
  try {
    const answer = await fetch(ask, { headers: { "X-API-Key": key }, cache: "no-store" });
    if (!answer.ok) {
      console.error("Sarvam would not give a line to the operator:", answer.status, (await answer.text()).slice(0, 300));
      return null;
    }
    const signed = (await answer.json()) as { url?: unknown; reference_id?: unknown } | null;
    return signed && typeof signed.url === "string" && typeof signed.reference_id === "string"
      ? { url: signed.url, reference_id: signed.reference_id }
      : null;
  } catch (error) {
    console.error("Sarvam could not be reached for a line to the operator:", error);
    return null;
  }
}

export async function GET(request: Request, context: RouteContext<"/api/operator/line/[...path]">) {
  // A plain link from another site cannot carry this header, so it cannot start a talk.
  if (!sameOrigin(request) || request.headers.get("x-maa-talk") !== "1") return refuse(403, "not_allowed");
  const { path } = await context.params;
  if (path.length !== 7 || path[0] !== "orgs" || path[2] !== "workspaces" || path[4] !== "apps" || path[6] !== "url") {
    return refuse(404, "unknown");
  }
  const who = await whoIs();
  if (!may(who, "leave-word")) return refuse(403, "not_allowed");
  const config = operatorConfig();
  if (operatorMode() !== "live" || !config) return refuse(404, "off");

  const rules = operatorRules();
  const meter = defaultMeter();
  const line = await openLineFor(who);
  try {
    const decision = await mayTalk(meter, line, rules);
    if (!decision.ok) return refuse(429, decision.why);
    // The credit limits are asked before Sarvam is: the day's cap and the reserve.
    await meter.guard(voiceAgentCost(rules.talkMinutes * 60));
  } catch (error) {
    if (error instanceof BudgetError) return refuse(429, "resting");
    console.error("The operator's minutes could not be checked:", error);
    return refuse(503, "failed");
  }

  const ask = new URL(`orgs/${config.org}/workspaces/${config.workspace}/apps/${config.app}/url`, SARVAM_AGENT_BASE);
  ask.searchParams.set("interaction_type", "call");
  if (config.version) ask.searchParams.set("version", config.version);
  const signed = await askSarvam(ask, config.key);
  if (!signed) return refuse(502, "failed");

  try {
    // Written down before the address leaves this server. If it cannot be written, no talk starts.
    await countTalk(meter, line, signed.reference_id, rules);
  } catch (error) {
    console.error("The talk could not be written in the ledger:", error);
    return refuse(503, "failed");
  }
  return Response.json(
    { url: signed.url, reference_id: signed.reference_id },
    { headers: { "cache-control": "no-store" } },
  );
}
