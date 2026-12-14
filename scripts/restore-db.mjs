// Restore the database from a backup file made by scripts/backup-db.mjs.
//
//   1. Download a backup from the R2 bucket "cic-student-aid-backups" (Cloudflare dashboard).
//   2. Look first (changes nothing):  node --env-file=.env.local scripts/restore-db.mjs backup.json
//   3. Really restore:                node --env-file=.env.local scripts/restore-db.mjs backup.json --yes
//
// It puts every row from the backup back, replacing a row that has the same ID. It never DELETES
// anything, so rows added after the backup stay. Run it against an empty or damaged database.
// Not restored: "admins" and "join_requests" (they point at Supabase login users, which a backup
// of these tables cannot recreate; admins are simply invited again) and the PDF files (those
// are in R2, and "materials" still points at them).
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

// Parents first, so a file never arrives before its course or section.
const RESTORE_ORDER = ["courses", "course_sections", "materials", "exams", "weekly_devices"];

const [file, flag] = process.argv.slice(2);
if (!file) {
  console.error("Usage: node --env-file=.env.local scripts/restore-db.mjs <backup.json> [--yes]");
  process.exit(1);
}

const backup = JSON.parse(readFileSync(file, "utf8"));
if (backup.version !== 1 || typeof backup.tables !== "object") {
  console.error("This doesn't look like a backup made by backup-db.mjs.");
  process.exit(1);
}

console.log(`Backup made ${backup.createdAt}`);
for (const name of RESTORE_ORDER) console.log(`  ${name}: ${(backup.tables[name] ?? []).length} rows`);

if (flag !== "--yes") {
  console.log("\nThis was a look only. Add --yes to really restore.");
  process.exit(0);
}

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

for (const name of RESTORE_ORDER) {
  const rows = backup.tables[name] ?? [];
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await db.from(name).upsert(rows.slice(i, i + 500));
    if (error) {
      console.error(`Restoring ${name} failed: ${error.message}`);
      process.exit(1);
    }
  }
  console.log(`Restored ${name}.`);
}
console.log("Done.");
