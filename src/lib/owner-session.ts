import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { requireEnv } from "@/lib/env";

export const OWNER_COOKIE = "cic_owner";
export const OWNER_SESSION_SECONDS = 14 * 24 * 60 * 60; // two weeks, then the owner opens the link again

// The signature covers the expiry time AND the stored token hash. Changing the secret link
// (which changes both OWNER_TOKEN_HASH and SESSION_SECRET) therefore ends every old session.
function sign(payload: string) {
  return createHmac("sha256", requireEnv("SESSION_SECRET"))
    .update(`${payload}.${requireEnv("OWNER_TOKEN_HASH")}`)
    .digest("base64url");
}

function sameText(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

// The value stored in the cookie: "v1.<expiry>.<signature>". It holds nothing secret.
export function createSessionValue() {
  const payload = `v1.${Math.floor(Date.now() / 1000) + OWNER_SESSION_SECONDS}`;
  return `${payload}.${sign(payload)}`;
}

export function verifySessionValue(value: string | undefined) {
  if (!value) return false;
  const parts = value.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return false;
  const expires = Number(parts[1]);
  if (!Number.isInteger(expires) || expires < Date.now() / 1000) return false;
  return sameText(parts[2], sign(`${parts[0]}.${parts[1]}`));
}

// Is this the secret from the owner's link? Only its SHA-256 hash is stored, never the token.
export function tokenMatches(token: string) {
  const actual = createHash("sha256").update(token).digest("hex");
  return sameText(actual, requireEnv("OWNER_TOKEN_HASH").trim().toLowerCase());
}

// True only when the request carries a valid owner cookie. Any problem (a missing setting, a
// damaged cookie) counts as "not the owner", so owner pages and actions fail closed.
export async function isOwner() {
  try {
    return verifySessionValue((await cookies()).get(OWNER_COOKIE)?.value);
  } catch {
    return false;
  }
}
