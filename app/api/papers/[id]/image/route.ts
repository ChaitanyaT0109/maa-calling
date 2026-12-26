/**
 * The photo of a paper she showed. It is for her family, on the line it was
 * shown on, and for nobody else: her bills and letters carry numbers and
 * names that the explanation leaves out.
 */
import { lineFor, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { getStore } from "@/lib/store";

export async function GET(_request: Request, context: RouteContext<"/api/papers/[id]/image">) {
  const { id } = await context.params;
  const who = await whoIs();
  if (!may(who, "read-family")) return new Response("Not found", { status: 404 });
  const line = await lineFor(who);
  const store = getStore();
  const word = line ? await store.findWord(line, id) : null;
  if (!word?.paper) return new Response("Not found", { status: 404 });
  const photo = await store.paperPhoto(line, id, word.paper.imageType);
  if (!photo) return new Response("Not found", { status: 404 });
  if ("url" in photo) {
    return new Response(null, { status: 302, headers: { location: photo.url, "cache-control": "private, max-age=300" } });
  }
  return new Response(new Uint8Array(photo.data), {
    headers: { "content-type": photo.type, "cache-control": "private, max-age=300", "x-content-type-options": "nosniff" },
  });
}
