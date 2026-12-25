/** The voice clip behind a call card, so the play button plays her real voice. */
import { getStore } from "@/lib/store";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/words/[id]/audio">,
) {
  const { id } = await context.params;
  const clip = await getStore().audio(id);
  if (!clip) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(clip.data), {
    headers: {
      "content-type": clip.type,
      "content-length": String(clip.data.byteLength),
      "cache-control": "private, max-age=3600",
    },
  });
}
