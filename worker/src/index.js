// CIC Student Aid PDF Worker.
// Serves PDFs from the private R2 bucket (binding PDFS) so students never touch Vercel for files.
// Read-only: GET, HEAD and OPTIONS only. Anything that isn't an uploaded PDF is a 404.

// Uploaded files are named <uuid>.pdf (a new unique key for every upload).
const PDF_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/;
const ONE_DAY = 86400;

// ALLOWED_ORIGINS is a comma-separated list of site addresses (see wrangler.jsonc).
function allowedOrigin(request, env) {
  const origin = request.headers.get("Origin");
  if (!origin) return null;
  const allowed = (env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
  if (allowed.includes("*")) return "*";
  return allowed.includes(origin) ? origin : null;
}

function baseHeaders(request, env) {
  const headers = new Headers({
    Vary: "Origin",
    "X-Content-Type-Options": "nosniff",
  });
  const origin = allowedOrigin(request, env);
  if (origin) {
    headers.set("Access-Control-Allow-Origin", origin);
    // PDF.js reads these to load a file in pieces.
    headers.set("Access-Control-Expose-Headers", "Content-Length, Content-Range, Accept-Ranges, ETag");
  }
  return headers;
}

function notFound(headers) {
  headers.set("Cache-Control", "no-store");
  return new Response("Not found", { status: 404, headers });
}

// "?download=Title" makes the browser save the file instead of showing it. The `download`
// attribute on a link is ignored across sites, so the Worker has to ask for it.
function attachment(name) {
  const cleaned = name.replace(/[\u0000-\u001f\u007f"\\\/:*?<>|]+/g, " ").trim().slice(0, 120) || "document";
  const fileName = cleaned.toLowerCase().endsWith(".pdf") ? cleaned : `${cleaned}.pdf`;
  const ascii = fileName.replace(/[^\x20-\x7e]/g, "_");
  const encoded = encodeURIComponent(fileName).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

function pdfHeaders(headers, object, url) {
  headers.set("Content-Type", "application/pdf");
  headers.set("Accept-Ranges", "bytes");
  headers.set("ETag", object.httpEtag);
  // Every upload has its own key, so a cached file is never stale. One day, as AGENTS.md says.
  headers.set("Cache-Control", `public, max-age=${ONE_DAY}`);
  const download = url.searchParams.get("download");
  headers.set("Content-Disposition", download ? attachment(download) : "inline");
}

export default {
  async fetch(request, env) {
    const headers = baseHeaders(request, env);

    if (request.method === "OPTIONS") {
      headers.set("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
      headers.set("Access-Control-Allow-Headers", "Range, If-Range, If-None-Match");
      headers.set("Access-Control-Max-Age", "86400");
      return new Response(null, { status: 204, headers });
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      headers.set("Allow", "GET, HEAD, OPTIONS");
      return new Response("Method not allowed", { status: 405, headers });
    }

    const url = new URL(request.url);
    const key = url.pathname.slice(1);
    if (!PDF_KEY.test(key)) return notFound(headers);

    if (request.method === "HEAD") {
      const head = await env.PDFS.head(key);
      if (!head) return notFound(headers);
      pdfHeaders(headers, head, url);
      headers.set("Content-Length", String(head.size));
      return new Response(null, { status: 200, headers });
    }

    // R2 reads the Range and If-None-Match headers straight from the request.
    const object = await env.PDFS.get(key, { range: request.headers, onlyIf: request.headers });
    if (!object) return notFound(headers);

    pdfHeaders(headers, object, url);

    // No body means the browser's cached copy is still good.
    if (!("body" in object)) return new Response(null, { status: 304, headers });

    let status = 200;
    if (object.range && request.headers.has("Range")) {
      const range = object.range;
      const start = range.offset ?? Math.max(0, object.size - (range.suffix ?? 0));
      const length = range.length ?? object.size - start;
      headers.set("Content-Range", `bytes ${start}-${start + length - 1}/${object.size}`);
      headers.set("Content-Length", String(length));
      status = 206;
    } else {
      headers.set("Content-Length", String(object.size));
    }

    return new Response(object.body, { status, headers });
  },
};
