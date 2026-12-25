/**
 * Sends the browser to Google to sign in. What it needs on the way back is
 * kept in a short-lived cookie its own scripts cannot read.
 */
import { NextResponse } from "next/server";
import { beginSignIn, googleConfig, redirectUriFor } from "@/lib/auth/google";
import { familiesReady } from "@/lib/people/ready";

export const PENDING_COOKIE = "mc-signin";

export async function GET(request: Request) {
  const config = googleConfig();
  const asked = new URL(request.url);
  if (!config) return NextResponse.redirect(new URL("/start?signin=unavailable", asked));
  // No use sending anyone to Google if there is nowhere to keep their family yet.
  if (!(await familiesReady())) return NextResponse.redirect(new URL("/start", asked));

  const { url, pending } = beginSignIn(config, redirectUriFor(request), asked.searchParams.get("next"));
  const response = NextResponse.redirect(url);
  response.cookies.set(PENDING_COOKIE, JSON.stringify(pending), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/auth/google",
    maxAge: 10 * 60,
  });
  return response;
}
