/** She has heard the reply. It stops waiting on her screen. */
import { lineFor, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { getStore } from "@/lib/store";

export async function POST(_request: Request, context: RouteContext<"/api/replies/[id]/heard">) {
  const { id } = await context.params;
  const who = await whoIs();
  if (!may(who, "hear-replies")) return new Response("Not found", { status: 404 });
  const store = getStore();
  const line = await lineFor(who);
  const reply = await store.findReply(line, id);
  if (!reply || (who.kind === "member" && reply.toId !== who.member.id)) {
    return new Response("Not found", { status: 404 });
  }
  const done = await store.markReplyHeard(line, id, new Date());
  return done ? Response.json({ heard: true }) : new Response("Not found", { status: 404 });
}
