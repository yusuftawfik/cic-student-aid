// Makes the owner's secret link token and the two values the app needs.
// Run it on your own computer:  node scripts/generate-owner-token.mjs
//
// - The TOKEN is the secret. Save it in a password manager and never send it in a chat.
//   Your owner link is:  <your site>/owner#<token>
// - OWNER_TOKEN_HASH and SESSION_SECRET go in .env.local and in Vercel. The token itself is never stored.
// - To change the token (this logs out every owner session), run this again and replace both values.
import { createHash, randomBytes } from "node:crypto";

const token = randomBytes(32).toString("base64url"); // 32 random bytes = 256 bits
const hash = createHash("sha256").update(token).digest("hex");
const sessionSecret = randomBytes(48).toString("base64url");

console.log("");
console.log("TOKEN (keep secret, password manager only):");
console.log(token);
console.log("");
console.log("Put these two lines in .env.local and in Vercel:");
console.log(`OWNER_TOKEN_HASH=${hash}`);
console.log(`SESSION_SECRET=${sessionSecret}`);
console.log("");
