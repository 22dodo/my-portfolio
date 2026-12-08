// Public: a resized photo from Google Drive, cached by Netlify so it loads fast.
// GET /photo-links/img/<Drive file ID>/<size, e.g. s2560 or h480>
// (ID and size are in the path: Netlify Image CDN drops query strings of same-site sources.)
// Only photos inside folders on the links list are served.
// The photo page puts Netlify Image CDN in front of this (WebP/AVIF, cached at the edge).
import { FOLDER, drive, getLinks, siteConfig } from "../../../../../lib/photoLinks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CACHE = "public, max-age=2592000"; // 30 days; the photo for an ID never changes

// IDs of every photo in the listed folders (and their album subfolders).
// Kept in memory for a few minutes, so most requests need no Drive lookup.
let allowed = { key: "", ids: new Set(), at: 0 };
async function listAll(cfg, origin, q, fields) {
  const out = []; let pageToken = "";
  do {
    const params = { q, fields: `nextPageToken,files(${fields})`, pageSize: "1000", includeItemsFromAllDrives: "true" };
    if (pageToken) params.pageToken = pageToken;
    const j = await drive(cfg, origin, "files", params);
    out.push(...j.files); pageToken = j.nextPageToken;
  } while (pageToken);
  return out;
}
async function allowedIds(origin) {
  const links = await getLinks(origin);
  const key = links.map((l) => l.id).join(",");
  if (allowed.key === key && Date.now() - allowed.at < 5 * 60e3) return allowed.ids;
  const cfg = await siteConfig(origin);
  const ids = new Set();
  await Promise.all(links.map(async (l) => {
    const items = await listAll(cfg, origin, `'${l.id}' in parents and trashed=false`, "id,mimeType").catch(() => []);
    await Promise.all(items.map(async (f) => {
      if (f.mimeType === FOLDER) {
        (await listAll(cfg, origin, `'${f.id}' in parents and mimeType contains 'image/' and trashed=false`, "id").catch(() => []))
          .forEach((x) => ids.add(x.id));
      } else if (f.mimeType?.startsWith("image/")) ids.add(f.id);
    }));
  }));
  allowed = { key, ids, at: Date.now() };
  return ids;
}

async function fetchWithRetry(url, tries = 4) {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { cache: "no-store" });
    if (r.ok || i >= tries - 1 || (r.status !== 429 && r.status < 500)) return r;
    await new Promise((res) => setTimeout(res, 400 * 2 ** i)); // Google throttles bursts
  }
}

export async function GET(req, { params }) {
  const origin = new URL(req.url).origin;
  const { id, size } = await params;
  if (!/^[\w-]{10,}$/.test(id) || !/^[swh]\d{2,4}$/.test(size)) return new Response("Bad request", { status: 400 });

  try {
    if (!(await allowedIds(origin)).has(id)) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  } catch {
    return new Response("Unavailable", { status: 503, headers: { "Cache-Control": "no-store" } });
  }

  const r = await fetchWithRetry(`https://lh3.googleusercontent.com/d/${id}=${size}`);
  if (!r.ok) return new Response("Image unavailable", { status: 502, headers: { "Cache-Control": "no-store" } });
  return new Response(r.body, {
    headers: {
      "Content-Type": r.headers.get("content-type") || "image/jpeg",
      "Cache-Control": CACHE,
      "Netlify-CDN-Cache-Control": `${CACHE}, durable`,
    },
  });
}
