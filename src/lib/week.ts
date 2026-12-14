// Which "week" a visit belongs to. Weeks start on Saturday, in Cairo time, so a student in any
// time zone (and the server, which runs in another country) all agree on the same week.
// No "server-only" here on purpose: the browser uses it too, to skip a call it already made.
const cairoDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Cairo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const cairoWeekday = new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Cairo", weekday: "short" });

// Days since the last Saturday, in the order a week runs for us.
const WEEK_ORDER = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

// The Saturday that started the current week, as "YYYY-MM-DD".
export function currentWeekStart(now = new Date()): string {
  const [year, month, day] = cairoDay.format(now).split("-").map(Number);
  const daysSinceSaturday = WEEK_ORDER.indexOf(cairoWeekday.format(now));
  return new Date(Date.UTC(year, month - 1, day - daysSinceSaturday)).toISOString().slice(0, 10);
}

// A device ID is a random UUID. Both the browser (which makes it) and the server (which checks
// it, and the database too) use this one shape.
export const DEVICE_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
