/** She has heard the reply. It stops waiting on her screen. */
import { getStore } from "@/lib/store";
import { currentLine } from "@/lib/store/session";

export async function POST(_request: Request, context: RouteContext<"/api/replies/[id]/heard">) {
  const { id } = await context.params;
  const done = await getStore().markReplyHeard(await currentLine(), id);
  return done ? Response.json({ heard: true }) : new Response("Not found", { status: 404 });
}
