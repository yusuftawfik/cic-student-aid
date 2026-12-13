import "server-only";
import { randomUUID } from "node:crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { requireEnv } from "@/lib/env";
import { MAX_PDF_BYTES } from "@/lib/limits";

export { MAX_PDF_BYTES };

// Every upload is stored under a brand new name, so a cached copy is never out of date.
// The Worker only serves names that look like this.
export const PDF_KEY_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/;

let client: S3Client | undefined;

function r2() {
  client ??= new S3Client({
    region: "auto",
    endpoint: `https://${requireEnv("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: requireEnv("R2_ACCESS_KEY_ID"),
      secretAccessKey: requireEnv("R2_SECRET_ACCESS_KEY"),
    },
    // R2 doesn't understand the extra checksum fields newer AWS tools add to upload links,
    // which would make every browser upload fail. Only send checksums when really required.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return client;
}

const bucket = () => requireEnv("R2_BUCKET_NAME");

export function newPdfKey() {
  return `${randomUUID()}.pdf`;
}

// A link the browser can use once, for 15 minutes, to put exactly this file in the bucket.
export function presignPdfUpload(key: string, size: number) {
  return getSignedUrl(
    r2(),
    new PutObjectCommand({ Bucket: bucket(), Key: key, ContentType: "application/pdf", ContentLength: size }),
    { expiresIn: 15 * 60 },
  );
}

function isMissing(error: unknown) {
  const e = error as { name?: string; $metadata?: { httpStatusCode?: number } };
  return e?.name === "NotFound" || e?.name === "NoSuchKey" || e?.$metadata?.httpStatusCode === 404;
}

// After an upload: is the file really there, how big is it, and does it start like a PDF?
// Returns null when the file isn't in the bucket.
export async function inspectUpload(key: string): Promise<{ size: number; isPdf: boolean } | null> {
  try {
    const head = await r2().send(new HeadObjectCommand({ Bucket: bucket(), Key: key }));
    const first = await r2().send(new GetObjectCommand({ Bucket: bucket(), Key: key, Range: "bytes=0-4" }));
    const bytes = (await first.Body?.transformToByteArray()) ?? new Uint8Array();
    return { size: head.ContentLength ?? 0, isPdf: new TextDecoder().decode(bytes) === "%PDF-" };
  } catch (error) {
    if (isMissing(error)) return null;
    throw error;
  }
}

// Deleting something that is already gone is fine, so this never complains about missing files.
export async function deleteObjects(keys: string[]) {
  const valid = keys.filter((key) => PDF_KEY_PATTERN.test(key));
  for (let i = 0; i < valid.length; i += 10) {
    await Promise.all(
      valid.slice(i, i + 10).map((Key) => r2().send(new DeleteObjectCommand({ Bucket: bucket(), Key }))),
    );
  }
}
