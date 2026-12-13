// The PDFs are served by the Cloudflare Worker (NEXT_PUBLIC_PDF_BASE_URL), never by Vercel.
// `r2Key` is the file's name in the bucket, like "3f2c…-….pdf".
const base = (process.env.NEXT_PUBLIC_PDF_BASE_URL ?? "").replace(/\/$/, "");

// With a title, the Worker adds a header that makes the browser save the file instead of
// showing it (the `download` attribute on a link is ignored for files on another site).
export function pdfUrl(r2Key: string, downloadAs?: string) {
  const url = `${base}/${r2Key}`;
  return downloadAs ? `${url}?download=${encodeURIComponent(downloadAs)}` : url;
}
