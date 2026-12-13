import "server-only";

// A simple counter per visitor address. It lives in the server's memory, so on Vercel each
// running copy keeps its own count. That is enough here: the owner token is 256 random bits, so
// guessing it is impossible anyway; this just stops noisy repeated attempts.
const attempts = new Map<string, { count: number; resetAt: number }>();

export function tooManyAttempts(key: string, limit = 10, windowMs = 15 * 60 * 1000) {
  const now = Date.now();

  if (attempts.size > 2000) {
    for (const [name, entry] of attempts) if (entry.resetAt < now) attempts.delete(name);
  }

  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}
