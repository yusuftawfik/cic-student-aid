import { currentWeekStart, DEVICE_ID_PATTERN } from "@/lib/week";

// The student's anonymous counting ID lives only in this browser. It is never tied to a name,
// an account or any result. Phase 4 calls countThisWeek() again when a student starts an exam.
const DEVICE_KEY = "cic-device-id";
const WEEK_KEY = "cic-counted-week";

let sending = false;

function newDeviceId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // Older browsers: build a random UUID by hand.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// Tells the server "this device was here this week", at most once a week per browser.
// It runs in the background and swallows every error (blocked storage, offline, server down,
// rate limit): counting must never slow down or break what the student is doing.
export function countThisWeek() {
  try {
    const week = currentWeekStart();
    if (sending || localStorage.getItem(WEEK_KEY) === week) return;

    let deviceId = localStorage.getItem(DEVICE_KEY);
    if (!deviceId || !DEVICE_ID_PATTERN.test(deviceId)) {
      deviceId = newDeviceId();
      localStorage.setItem(DEVICE_KEY, deviceId);
    }

    sending = true;
    fetch("/api/count", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceId }),
      keepalive: true,
    })
      .then((response) => {
        // Only remember the week once the server confirmed, so a failed try happens again next time.
        if (response.ok) localStorage.setItem(WEEK_KEY, week);
      })
      .catch(() => {})
      .finally(() => {
        sending = false;
      });
  } catch {
    // No storage or no crypto in this browser: this student simply isn't counted.
  }
}
