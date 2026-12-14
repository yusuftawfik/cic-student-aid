import { NextResponse } from "next/server";
import { tooManyAttempts } from "@/lib/rate-limit";
import { supabase } from "@/lib/supabase";
import { currentWeekStart, DEVICE_ID_PATTERN } from "@/lib/week";

// Anonymous weekly counting. The browser says "this random ID was here"; we keep one row per
// device per week and nothing else: no name, no address, no course, no file.
function reply(status: number, body: object = {}) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

// Many students share campus Wi-Fi, so one address is allowed a lot before it is slowed down.
// A device only reports once a week, so real traffic never gets near this.
const MAX_PER_ADDRESS = 500;
const WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  // Only our own pages may report. This keeps other websites from adding to the count, but it is
  // not proof: anyone who really wants to can still send fake IDs, which is why the numbers are
  // called approximate.
  const origin = request.headers.get("origin");
  if (origin) {
    let sameSite = false;
    try {
      sameSite = new URL(origin).host === request.headers.get("host");
    } catch {
      // A malformed origin counts as foreign.
    }
    if (!sameSite) return reply(403, { error: "forbidden" });
  }

  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (tooManyAttempts(`count:${visitor}`, MAX_PER_ADDRESS, WINDOW_MS)) {
    return reply(429, { error: "rate_limited" });
  }

  let deviceId = "";
  try {
    const text = await request.text();
    if (text.length <= 200) {
      const body = JSON.parse(text) as { deviceId?: unknown };
      if (typeof body.deviceId === "string") deviceId = body.deviceId;
    }
  } catch {
    // An unreadable request is treated like a missing ID.
  }
  if (!DEVICE_ID_PATTERN.test(deviceId)) return reply(400, { error: "invalid" });

  try {
    // "Do nothing if this device is already counted this week", so repeats are harmless.
    const { error } = await supabase()
      .from("weekly_devices")
      .upsert({ device_id: deviceId, week_start: currentWeekStart() }, { onConflict: "device_id,week_start", ignoreDuplicates: true });
    if (error) throw new Error(error.message);
    return reply(200, { ok: true });
  } catch (error) {
    console.error("Could not record a weekly device:", error instanceof Error ? error.message : "unknown error");
    return reply(500, { error: "server" });
  }
}
