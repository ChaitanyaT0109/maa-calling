/**
 * Bulbul's reading of a reply, so an elder can hear what her family wrote.
 * It is handed over only to the line the reply was sent on.
 *
 * A reply is normally read aloud when it is sent. One that was not (speech
 * was unavailable at that moment) is read now, and the reading is kept.
 */
import { serveClip } from "@/lib/audio/range";
import { languageOf, readAloud } from "@/lib/pipeline/readAloud";
import { lineFor, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { getStore } from "@/lib/store";

export async function GET(request: Request, context: RouteContext<"/api/replies/[id]/audio">) {
  const { id } = await context.params;
  const store = getStore();
  const who = await whoIs();
  if (!may(who, "hear-replies")) return new Response("Not found", { status: 404 });
  const line = await lineFor(who);
  const reply = await store.findReply(line, id);
  // In a real family a reply is read only on the phone of the one it was sent to.
  if (!reply || (who.kind === "member" && reply.toId !== who.member.id)) {
    return new Response("Not found", { status: 404 });
  }

  let clip = await store.replyVoice(line, id);
  if (!clip && line !== null) {
    try {
      const voice = await readAloud(reply.spoken, languageOf(reply.spoken), `reply ${id}, read on listen`);
      await store.saveReplyVoice(line, id, voice);
      clip = (await store.replyVoice(line, id)) ?? { type: "audio/wav", data: voice };
    } catch (error) {
      console.error("Reply could not be read aloud:", error);
      return new Response("It cannot be read aloud right now.", { status: 503 });
    }
  }
  if (!clip) return new Response("Not found", { status: 404 });

  if ("url" in clip) {
    return new Response(null, {
      status: 302,
      // Not kept: a link to a reading made a moment ago must not be cached away.
      headers: { location: clip.url, "cache-control": "private, no-store" },
    });
  }
  return serveClip(clip.data, clip.type, request.headers.get("range"));
}
