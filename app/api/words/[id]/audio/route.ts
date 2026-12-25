/**
 * The voice clip behind a call card, so the play button plays her real voice.
 * A clip is handed over only to the line it was left on.
 */
import { serveClip } from "@/lib/audio/range";
import { getStore } from "@/lib/store";
import { currentLine } from "@/lib/store/session";

export async function GET(request: Request, context: RouteContext<"/api/words/[id]/audio">) {
  const { id } = await context.params;
  const clip = await getStore().audio(await currentLine(), id);
  if (!clip) return new Response("Not found", { status: 404 });
  if ("url" in clip) {
    // Hosted: send the browser to a short-lived link straight into storage.
    return new Response(null, {
      status: 302,
      headers: { location: clip.url, "cache-control": "private, max-age=300" },
    });
  }
  return serveClip(clip.data, clip.type, request.headers.get("range"));
}
