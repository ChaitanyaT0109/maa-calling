/** Signs this browser out. A POST, so no link or picture on another site can do it. */
import { NextResponse } from "next/server";
import { endSession, sameOrigin } from "@/lib/auth/session";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response("Not allowed", { status: 403 });
  await endSession();
  return NextResponse.redirect(new URL("/", request.url), 303);
}
