/**
 * Changes one thing about someone in a family: the number the Call button
 * rings. Only the organiser can, and only for someone in their own family.
 */
import { sameOrigin, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { tidyPhone } from "@/lib/family/setup";
import { getPeople } from "@/lib/people";

export async function PATCH(request: Request, context: RouteContext<"/api/members/[id]">) {
  if (!sameOrigin(request)) return Response.json({ error: "not_allowed" }, { status: 403 });
  const who = await whoIs();
  if (who.kind !== "member" || !may(who, "manage")) {
    return Response.json({ error: "not_allowed" }, { status: 403 });
  }
  const { id } = await context.params;
  let body: { phone?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  // An empty number takes it away; anything else must be a mobile number.
  const typed = String(body.phone ?? "").trim();
  const phone = typed === "" ? undefined : tidyPhone(typed);
  if (typed !== "" && !phone) return Response.json({ error: "bad_input", field: "phone" }, { status: 400 });

  const done = await getPeople().setPhone(who.family.id, id, phone);
  // Someone in another family is simply not found.
  return done ? Response.json({ phone: phone ?? null }) : Response.json({ error: "unknown_member" }, { status: 404 });
}
