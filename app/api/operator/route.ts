/**
 * The operator who talks back: whether she is free.
 *
 *   GET  ?lang=te  for her page, before it offers the second button.
 *        "ready", "resting" (the day's minutes are used), "had_one" (this
 *        line has had its talk today) or "off" (not set up, or not in a
 *        language she speaks).
 */
import { lineFor, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { isSpeechLang } from "@/lib/i18n";
import { mayTalk } from "@/lib/operator/budget";
import { OPERATOR_LANGS, operatorMode, operatorRules } from "@/lib/operator/config";
import { defaultMeter } from "@/lib/sarvam/meter";

export async function GET(request: Request) {
  const who = await whoIs();
  if (!may(who, "leave-word")) return Response.json({ error: "not_allowed" }, { status: 403 });
  const lang = new URL(request.url).searchParams.get("lang") ?? "";
  const mode = operatorMode();
  if (mode === "off" || !isSpeechLang(lang) || !OPERATOR_LANGS[lang]) return Response.json({ state: "off" });

  const rules = operatorRules();
  try {
    const decision = await mayTalk(defaultMeter(), (await lineFor(who)) ?? "", rules);
    return Response.json(
      {
        state: decision.ok ? "ready" : decision.why,
        mode,
        talkSeconds: rules.talkMinutes * 60,
        used: decision.used,
        cap: rules.minutesPerDay,
      },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    // If the minutes cannot be read, she is not offered: the dial is always there.
    console.error("The operator's minutes could not be read:", error);
    return Response.json({ state: "off" });
  }
}
