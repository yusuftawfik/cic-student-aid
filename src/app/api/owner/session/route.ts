import { NextResponse } from "next/server";
import { createSessionValue, OWNER_COOKIE, OWNER_SESSION_SECONDS, tokenMatches } from "@/lib/owner-session";
import { tooManyAttempts } from "@/lib/rate-limit";

// Receives the secret from the owner's link, checks it against the stored hash, and sets the
// signed session cookie. The token is never logged and never stored.
function reply(body: object, status: number, extra?: Record<string, string>) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...extra } });
}

export async function POST(request: Request) {
  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (tooManyAttempts(visitor)) return reply({ error: "rate_limited" }, 429, { "Retry-After": "900" });

  let token = "";
  try {
    const body = (await request.json()) as { token?: unknown };
    if (typeof body.token === "string") token = body.token.trim();
  } catch {
    // An unreadable request is treated like a wrong token.
  }

  try {
    if (!token || token.length > 200 || !tokenMatches(token)) return reply({ error: "invalid" }, 401);

    const response = reply({ ok: true }, 200);
    response.cookies.set({
      name: OWNER_COOKIE,
      value: createSessionValue(),
      httpOnly: true,
      // Browsers refuse "Secure" cookies on plain http, so it is switched on for the live site only.
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: OWNER_SESSION_SECONDS,
    });
    return response;
  } catch (error) {
    console.error("Owner sign-in is not set up:", error instanceof Error ? error.message : "unknown error");
    return reply({ error: "server" }, 500);
  }
}
