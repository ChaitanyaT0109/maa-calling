/**
 * Starts setting a family up on this device without Google.
 *
 * Only offered where Google sign-in has not been switched on (local work, or
 * a copy of the site without the keys). The device then holds the only way
 * in, so this is the fallback and not the front door.
 */
import { googleConfig } from "@/lib/auth/google";
import { deviceLabel, sameOrigin, startSession, whoIs } from "@/lib/auth/session";
import { getPeople } from "@/lib/people";
import { familiesReady } from "@/lib/people/ready";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "not_allowed" }, { status: 403 });
  if (googleConfig()) return Response.json({ error: "use_google" }, { status: 400 });
  if (!(await familiesReady())) return Response.json({ error: "not_open" }, { status: 503 });
  const who = await whoIs();
  if (who.kind !== "visitor") return Response.json({ ok: true });

  let name = "";
  try {
    name = String(((await request.json()) as { name?: unknown }).name ?? "").trim().slice(0, 40);
  } catch {
    // No name is fine: the next step asks for it.
  }
  const account = await getPeople().createAccount({ googleSub: null, name: name || "Friend" });
  await startSession({
    familyId: null,
    memberId: null,
    accountId: account.id,
    device: deviceLabel(request.headers.get("user-agent")),
  });
  return Response.json({ ok: true });
}
