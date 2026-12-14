import "server-only";
import { supabase } from "@/lib/supabase";
import { currentWeekStart } from "@/lib/week";

// The two numbers for the owner. Both are approximate: a student who clears their browser data
// or uses two phones counts as a new device.
export type VisitorCounts = {
  thisWeek: number; // devices seen since this week's Saturday (Cairo time)
  allTime: number; // different devices ever seen: the number for the CV
};

export async function getVisitorCounts(): Promise<VisitorCounts> {
  const db = supabase();
  const [week, all] = await Promise.all([
    db.from("weekly_devices").select("device_id", { count: "exact", head: true }).eq("week_start", currentWeekStart()),
    db.rpc("count_distinct_devices"),
  ]);
  if (week.error) throw new Error(`Could not count this week's devices: ${week.error.message}`);
  if (all.error) throw new Error(`Could not count all devices: ${all.error.message}`);
  return { thisWeek: week.count ?? 0, allTime: Number(all.data ?? 0) };
}
