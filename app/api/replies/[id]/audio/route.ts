/**
 * Bulbul's reading of a reply, so an elder can hear what her family wrote.
 * It is handed over only to the line the reply was sent on.
 *
 * A reply is normally read aloud when it is sent. One that was not (speech
 * was unavailable at that moment) is read now, and the reading is kept.
 */
import { serveClip } from "@/lib/audio/range";
import { languageOf, readAloud } from "@/lib/pipeline/readAloud";
import { getStore } from "@/lib/store";
import { currentLine } from "@/lib/store/session";

export async function GET(request: Request, context: RouteContext<"/api/replies/[id]/audio">) {
  const { id } = await context.params;
  const store = getStore();
  const line = await currentLine();

  let clip = await store.replyVoice(line, id);
  if (!clip && line !== null) {
    const reply = await store.findReply(line, id);
    if (!reply) return new Response("Not found", { status: 404 });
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
