/**
 * What she was told about a paper, as sound: Bulbul's reading. Her own page
 * plays it, so it is given to whoever may leave word on this line as well
 * as to her family. It holds only the explanation, never the paper's numbers.
 */
import { serveClip } from "@/lib/audio/range";
import { lineFor, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { getStore } from "@/lib/store";

export async function GET(request: Request, context: RouteContext<"/api/papers/[id]/audio">) {
  const { id } = await context.params;
  const who = await whoIs();
  if (!may(who, "leave-word") && !may(who, "read-family")) return new Response("Not found", { status: 404 });
  if (!/-p-/.test(id)) return new Response("Not found", { status: 404 });
  const clip = await getStore().audio(await lineFor(who), id);
  if (!clip) return new Response("Not found", { status: 404 });
  if ("url" in clip) {
    return new Response(null, { status: 302, headers: { location: clip.url, "cache-control": "private, max-age=300" } });
  }
  return serveClip(clip.data, clip.type, request.headers.get("range"));
}
