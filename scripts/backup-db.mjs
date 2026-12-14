// Weekly database backup (Phase 3).
//
// Reads every table through the server-only secret key, writes ONE dated JSON file to a private
// R2 bucket (not the PDF bucket), and keeps the newest 12 backups (about a semester of weeks).
// It runs from GitHub Actions every week (.github/workflows/backup.yml) and can also be run by
// hand:   node --env-file=.env.local scripts/backup-db.mjs
//
// It exits with an error on ANY problem, so a broken backup fails loudly (GitHub emails you)
// instead of quietly leaving you with nothing. It never prints secrets.
//
// What is NOT in here: the PDFs themselves (R2 already stores them safely, and the "materials"
// table below remembers which file is which), and Supabase's internal login users.
import { DeleteObjectsCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { createClient } from "@supabase/supabase-js";

const KEEP_BACKUPS = 12;
const PREFIX = "backups/";

// "invites" is left out on purpose: those are short-lived secrets, useless in a backup.
// "order" is the primary key, so paging through 1000 rows at a time never skips or repeats one.
const TABLES = [
  { name: "courses", order: ["id"] },
  { name: "course_sections", order: ["id"] },
  { name: "materials", order: ["id"] },
  { name: "exams", order: ["id"] },
  { name: "admins", order: ["user_id"] },
  { name: "join_requests", order: ["id"] },
  { name: "weekly_devices", order: ["device_id", "week_start"] },
];

function need(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing setting ${name}.`);
  return value;
}

async function readTable(db, { name, order }) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    let query = db.from(name).select("*");
    for (const column of order) query = query.order(column);
    const { data, error } = await query.range(from, from + 999);
    if (error) throw new Error(`Could not read ${name}: ${error.message}`);
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) return rows;
  }
}

async function main() {
  const db = createClient(need("NEXT_PUBLIC_SUPABASE_URL"), need("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const bucket = need("BACKUP_R2_BUCKET_NAME");
  const r2 = new S3Client({
    region: "auto",
    endpoint: `https://${need("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: need("BACKUP_R2_ACCESS_KEY_ID"),
      secretAccessKey: need("BACKUP_R2_SECRET_ACCESS_KEY"),
    },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });

  const tables = {};
  for (const table of TABLES) {
    tables[table.name] = await readTable(db, table);
    console.log(`${table.name}: ${tables[table.name].length} rows`);
  }

  const createdAt = new Date();
  const key = `${PREFIX}${createdAt.toISOString().replace(/[:.]/g, "-")}.json`;
  const body = JSON.stringify({ version: 1, createdAt: createdAt.toISOString(), tables });
  await r2.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: "application/json" }));
  console.log(`Saved ${key} (${(Buffer.byteLength(body) / 1024).toFixed(1)} KB)`);

  // Keep only the newest backups. The names start with the date, so sorting them sorts by age.
  const keys = [];
  let token;
  do {
    const page = await r2.send(new ListObjectsV2Command({ Bucket: bucket, Prefix: PREFIX, ContinuationToken: token }));
    keys.push(...(page.Contents ?? []).map((object) => object.Key));
    token = page.NextContinuationToken;
  } while (token);

  const old = keys.sort().reverse().slice(KEEP_BACKUPS);
  if (old.length > 0) {
    await r2.send(new DeleteObjectsCommand({ Bucket: bucket, Delete: { Objects: old.map((Key) => ({ Key })) } }));
    console.log(`Removed ${old.length} older backup(s).`);
  }
}

main().catch((error) => {
  console.error("Backup FAILED:", error instanceof Error ? error.message : error);
  process.exit(1);
});
