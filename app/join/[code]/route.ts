/**
 * Puts this browser on a named line, then goes home.
 *
 * Open /join/<code> on two devices and they share one family line: a phone
 * can be "Amma's phone" while a laptop shows the family page. Anyone who
 * knows the code can join, so pick one that is not easy to guess.
 */
import { NextResponse } from "next/server";
import { isLine, LINE_COOKIE } from "@/lib/store/line";
import { lineCookie } from "@/lib/store/session";

export async function GET(request: Request, context: RouteContext<"/join/[code]">) {
  const { code } = await context.params;
  const line = code.toLowerCase();
  if (!isLine(line)) {
    return new Response("A line code is 3 to 32 letters, digits or hyphens.", { status: 400 });
  }
  const response = NextResponse.redirect(new URL("/", request.url));
  response.cookies.set(LINE_COOKIE, line, lineCookie);
  return response;
}
