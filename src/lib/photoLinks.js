// The list of photo-sharing links: [{ slug, id, name, createdAt }].
// Each one opens /shared-photos/<slug>, showing the Google Drive folder <id>.
// Stored in Netlify Blobs (a small key-value store that comes with every
// Netlify site). Locally, where Netlify Blobs isn't available, a JSON file in
// the system temp folder is used instead.
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";

const KEY = "links";
const LOCAL_FILE = path.join(os.tmpdir(), "shared-photos-links.json");
const API = "https://www.googleapis.com/drive/v3";
export const FOLDER = "application/vnd.google-apps.folder";

export const slugify = (n) =>
  String(n).normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
export const cleanId = (v) =>
  String(v || "").trim().replace(/^.*\/folders\//, "").replace(/^.*[?&]id=/, "").replace(/[?#&/].*$/, "");

const missingEnv = (e) => /MissingBlobsEnvironment|environment has not been configured/i.test(`${e?.name} ${e?.message}`);

async function store() {
  try {
    const { getStore } = await import("@netlify/blobs");
    return getStore({ name: "shared-photos", consistency: "strong" });
  } catch {
    return null;
  }
}

async function readRaw() {
  const s = await store();
  if (s) {
    try { return await s.get(KEY, { type: "json" }); }
    catch (e) { if (!missingEnv(e)) throw e; }
  }
  try { return JSON.parse(await fs.readFile(LOCAL_FILE, "utf8")); } catch { return null; }
}

export async function saveLinks(list) {
  const s = await store();
  if (s) {
    try { await s.setJSON(KEY, list); return; }
    catch (e) { if (!missingEnv(e)) throw e; }
  }
  await fs.writeFile(LOCAL_FILE, JSON.stringify(list));
}

// API key and the original folder come from the public config file of the photo page.
export async function siteConfig(origin) {
  const js = await (await fetch(`${origin}/shared-photos/config.js`, { cache: "no-store" })).text();
  const get = (k) => (js.match(new RegExp(`\\b${k}\\s*:\\s*["']([^"']+)["']`)) || [])[1] || "";
  return { apiKey: get("apiKey"), root: cleanId(get("rootFolderId")) };
}

export function drive(cfg, origin, pathname, params) {
  const p = new URLSearchParams({ supportsAllDrives: "true", ...params, key: cfg.apiKey });
  return fetch(`${API}/${pathname}?${p}`, { headers: { Referer: `${origin}/` }, cache: "no-store" }).then(async (r) => {
    if (r.ok) return r.json();
    const e = new Error(r.status === 404 || r.status === 403
      ? "Can't open that folder. In Drive, set it to Share → Anyone with the link → Viewer."
      : `Google Drive error ${r.status}`);
    e.status = r.status;
    throw e;
  });
}

export async function countPhotos(cfg, origin, id) {
  let n = 0, pageToken = "";
  do {
    const params = { q: `'${id}' in parents and mimeType contains 'image/' and trashed=false`, fields: "nextPageToken,files(id)", pageSize: "1000", includeItemsFromAllDrives: "true" };
    if (pageToken) params.pageToken = pageToken;
    const j = await drive(cfg, origin, "files", params);
    n += j.files.length;
    pageToken = j.nextPageToken;
  } while (pageToken);
  return n;
}

// The saved links. The very first time, the list starts with the site's
// original folder (rootFolderId in config.js) so its link keeps working.
export async function getLinks(origin) {
  const saved = await readRaw();
  if (Array.isArray(saved)) return saved;
  let seed = [];
  try {
    const cfg = await siteConfig(origin);
    if (cfg.apiKey && cfg.root) {
      const f = await drive(cfg, origin, `files/${cfg.root}`, { fields: "id,name" });
      seed = [{ slug: slugify(f.name) || "photos", id: f.id, name: f.name, createdAt: new Date().toISOString() }];
    }
  } catch {}
  await saveLinks(seed);
  return seed;
}
