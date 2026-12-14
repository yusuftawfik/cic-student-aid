import { NextResponse } from "next/server";
import { tooManyAttempts } from "@/lib/rate-limit";
import { supabase } from "@/lib/supabase";

// "Is the site alive, and can it reach its database?" for the uptime monitor.
// Answers 200 when both work and 503 when the database does not, so the monitor can alert.
// The small database read also counts as activity, which stops the free Supabase project from
// pausing itself when no one has used it for a week. It reveals nothing about the data.
export const dynamic = "force-dynamic";

function reply(status: number, ok: boolean) {
  return NextResponse.json({ ok }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request) {
  // A monitor checks every few minutes; anything much faster than that is not a monitor.
  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (tooManyAttempts(`health:${visitor}`, 60, 15 * 60 * 1000)) return reply(429, false);

  try {
    const { error } = await supabase().from("courses").select("id", { head: true, count: "exact" }).limit(1);
    if (error) throw new Error(error.message);
    return reply(200, true);
  } catch (error) {
    console.error("Health check failed:", error instanceof Error ? error.message : "unknown error");
    return reply(503, false);
  }
}
