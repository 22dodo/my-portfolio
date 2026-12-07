// Password-protected list of the photo-sharing links served from /shared-photos.
//
// Set the password in Netlify: Site configuration → Environment variables →
// SHARED_PHOTOS_PASSWORD. The browser asks for it (any username works).
//
// "Active links" are the folders (or Drive shortcuts to folders) inside the main
// shared Drive folder, plus the main folder itself if it holds photos directly.
// The Drive API key and main folder ID are read from /shared-photos/config.js.
import { createHash, timingSafeEqual } from "node:crypto";
import { getDeleted, setDeleted } from "../../lib/photoLinks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const API = "https://www.googleapis.com/drive/v3";
const FOLDER = "application/vnd.google-apps.folder";
const SHORTCUT = "application/vnd.google-apps.shortcut";

const slugify = (n) =>
  String(n).normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const cleanId = (v) =>
  String(v || "").trim().replace(/^.*\/folders\//, "").replace(/^.*[?&]id=/, "").replace(/[?#&/].*$/, "");
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const sha = (s) => createHash("sha256").update(String(s)).digest();
const noStore = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

function authorized(req, password) {
  const h = req.headers.get("authorization") || "";
  if (!h.startsWith("Basic ")) return false;
  const decoded = Buffer.from(h.slice(6), "base64").toString("utf8");
  return timingSafeEqual(sha(decoded.slice(decoded.indexOf(":") + 1)), sha(password));
}

async function siteConfig(origin) {
  const r = await fetch(`${origin}/shared-photos/config.js`, { cache: "no-store" });
  const js = await r.text();
  const get = (k) => (js.match(new RegExp(`\\b${k}\\s*:\\s*["']([^"']+)["']`)) || [])[1] || "";
  return { apiKey: get("apiKey"), root: cleanId(get("rootFolderId")) };
}

function drive(cfg, origin, path, params) {
  const p = new URLSearchParams({ supportsAllDrives: "true", ...params, key: cfg.apiKey });
  return fetch(`${API}/${path}?${p}`, { headers: { Referer: `${origin}/` }, cache: "no-store" }).then(async (r) => {
    if (r.ok) return r.json();
    const e = new Error(r.status === 404 ? "not found or not shared" : `Drive error ${r.status}`);
    e.status = r.status;
    throw e;
  });
}

async function countPhotos(cfg, origin, id) {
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

async function activeLinks(cfg, origin) {
  const [main, kids] = await Promise.all([
    drive(cfg, origin, `files/${cfg.root}`, { fields: "id,name" }),
    drive(cfg, origin, "files", {
      q: `'${cfg.root}' in parents and (mimeType='${FOLDER}' or mimeType='${SHORTCUT}') and trashed=false`,
      fields: "files(id,name,mimeType,shortcutDetails(targetId,targetMimeType))", pageSize: "1000", orderBy: "name_natural",
      includeItemsFromAllDrives: "true",
    }),
  ]);
  const folders = kids.files
    .filter((f) => f.mimeType === FOLDER || f.shortcutDetails?.targetMimeType === FOLDER)
    .map((f) => ({ id: f.mimeType === FOLDER ? f.id : f.shortcutDetails.targetId, name: f.name, shortcut: f.mimeType === SHORTCUT }));
  const all = [{ id: main.id, name: main.name, main: true }, ...folders];
  const seen = new Map();
  const rows = await Promise.all(all.map(async (f) => {
    let photos = null, problem = "";
    try { photos = await countPhotos(cfg, origin, f.id); } catch (e) { problem = e.message; }
    return { ...f, photos, problem, slug: slugify(f.name) };
  }));
  for (const r of rows) seen.set(r.slug, (seen.get(r.slug) || 0) + 1);
  return {
    main,
    rows: rows
      .filter((r) => !r.main || r.photos) // the main folder only counts if it holds photos itself
      .map((r) => ({ ...r, url: `${origin}/shared-photos/${r.slug}`, clash: seen.get(r.slug) > 1 })),
  };
}

function page(status, body) {
  return new Response(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>Photo links</title><style>${CSS}</style></head><body><main>${body}</main><script>${JS}</script></body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", ...noStore } });
}

// POST {action: "delete" | "restore", id, name, slug}: turn a link off or back on.
export async function POST(req) {
  const password = process.env.SHARED_PHOTOS_PASSWORD;
  if (!password || !authorized(req, password)) {
    await new Promise((r) => setTimeout(r, 800));
    return Response.json({ error: "Password required." }, { status: 401, headers: noStore });
  }
  let body;
  try { body = await req.json(); } catch { body = {}; }
  const id = cleanId(body.id);
  if (!/^[\w-]{10,}$/.test(id) || !["delete", "restore"].includes(body.action)) {
    return Response.json({ error: "Bad request." }, { status: 400, headers: noStore });
  }
  const list = (await getDeleted()).filter((d) => d.id !== id);
  if (body.action === "delete") {
    list.unshift({ id, name: String(body.name || "").slice(0, 200), slug: slugify(body.slug || body.name || id), deletedAt: new Date().toISOString() });
  }
  await setDeleted(list);
  return Response.json({ ok: true }, { headers: noStore });
}

export async function GET(req) {
  const password = process.env.SHARED_PHOTOS_PASSWORD;
  if (!password) {
    return page(503, `<h1>Not set up yet</h1><p class="sub">Add an environment variable named <b>SHARED_PHOTOS_PASSWORD</b> in Netlify
      (Site configuration → Environment variables), then redeploy the site.</p>`);
  }
  if (!authorized(req, password)) {
    await new Promise((r) => setTimeout(r, 800)); // slow down password guessing
    return new Response("Password required.", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="Shared photo links", charset="UTF-8"', ...noStore },
    });
  }

  const url = new URL(req.url);
  const origin = url.origin;
  const cfg = await siteConfig(origin);
  if (!cfg.apiKey || !cfg.root) return page(500, `<h1>Missing settings</h1><p class="sub">apiKey or rootFolderId is empty in /shared-photos/config.js.</p>`);

  // ?check=<Drive folder link>: which link to send for that folder (JSON, used by the form below).
  if (url.searchParams.has("check")) {
    const id = cleanId(url.searchParams.get("check"));
    try {
      const f = await drive(cfg, origin, `files/${id}`, { fields: "id,name,mimeType" });
      if (f.mimeType !== FOLDER) throw Object.assign(new Error("That link is to a single file, not a folder."), { status: 400 });
      const { rows } = await activeLinks(cfg, origin);
      const hit = rows.find((r) => r.id === id);
      const photos = await countPhotos(cfg, origin, id);
      const isDeleted = (await getDeleted()).some((d) => d.id === id);
      return Response.json({ name: f.name, photos, deleted: isDeleted, url: hit ? hit.url : `${origin}/shared-photos/?folder=${id}`, short: !!hit }, { headers: noStore });
    } catch (e) {
      const msg = e.status === 404 || e.status === 403
        ? "Can't open that folder. In Drive, set it to Share → Anyone with the link → Viewer."
        : e.message;
      return Response.json({ error: msg }, { status: 400, headers: noStore });
    }
  }

  let data, deleted;
  try { [data, deleted] = await Promise.all([activeLinks(cfg, origin), getDeleted()]); }
  catch (e) { return page(502, `<h1>Couldn't load the links</h1><p class="sub">${esc(e.message)}</p>`); }
  const deletedIds = new Set(deleted.map((d) => d.id));
  const active = data.rows.filter((r) => !deletedIds.has(r.id));

  const rows = active.map((r) => `
    <div class="row${r.problem ? " bad" : ""}">
      <div class="info">
        <span><b>${esc(r.name)}</b>${r.shortcut ? ' <span class="tag">shortcut</span>' : ""}${r.main ? ' <span class="tag">main folder</span>' : ""}</span>
        <span class="url">${esc(r.url.replace(/^https?:\/\//, ""))}</span>
        <span class="meta">${r.problem ? `Not working: ${esc(r.problem)}. Share it as “Anyone with the link”.`
          : `${r.photos} photo${r.photos === 1 ? "" : "s"}`}${r.clash ? " · ⚠ another folder has the same link, rename one" : ""}</span>
      </div>
      <div class="btns">
        <button class="btn primary" data-copy="${esc(r.url)}">Copy link</button>
        <a class="btn" href="${esc(r.url)}" target="_blank" rel="noopener">Open</a>
        <a class="btn" href="https://drive.google.com/drive/folders/${esc(r.id)}" target="_blank" rel="noopener">Drive</a>
        <button class="btn danger" data-act="delete" data-id="${esc(r.id)}" data-name="${esc(r.name)}" data-slug="${esc(r.slug)}">Delete</button>
      </div>
    </div>`).join("");
  const deletedRows = deleted.map((d) => `
    <div class="row off">
      <div class="info"><b>${esc(d.name)}</b>
        <span class="url">${esc(`${origin}/shared-photos/${d.slug}`.replace(/^https?:\/\//, ""))}</span>
        <span class="meta">Deleted ${esc(new Date(d.deletedAt).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" }))} · photos are still in Google Drive</span></div>
      <div class="btns"><button class="btn" data-act="restore" data-id="${esc(d.id)}">Restore</button></div>
    </div>`).join("");

  return page(200, `
    <h1>Photo links</h1>
    <p class="sub">Every folder inside <b>${esc(data.main.name)}</b> on Google Drive has its own link.
      To add a link, put a folder (or a Drive shortcut to it) in <b>${esc(data.main.name)}</b>.
      To turn a link off, move the folder out or stop sharing it.</p>
    <h2>Active links (${active.length})</h2>
    <div class="list">${rows || '<p class="sub">No active links.</p>'}</div>
    <h2>Link for any Drive folder</h2>
    <form id="check"><input name="link" placeholder="Paste a Google Drive folder link" required autocomplete="off" spellcheck="false">
      <button class="btn primary">Get link</button></form>
    <div id="out"></div>
    <p class="sub small">Folders outside ${esc(data.main.name)} get a longer link and aren't listed above.</p>
    ${deleted.length ? `<h2>Deleted links (${deleted.length})</h2><div class="list">${deletedRows}</div>` : ""}`);
}

const CSS = `
:root{--bg:#f7f6f3;--fg:#1d1b19;--muted:#77716a;--line:#e6e2dc;--card:#fff;--accent:#1d1b19;--accent-fg:#fff;--blue:#2f6fed;color-scheme:light dark}
@media (prefers-color-scheme:dark){:root{--bg:#131211;--fg:#f1eee9;--muted:#9a948c;--line:#2a2826;--card:#1c1b19;--accent:#f1eee9;--accent-fg:#131211}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;-webkit-font-smoothing:antialiased}
main{max-width:820px;margin:0 auto;padding:44px 20px 80px}h1{font-size:clamp(28px,4vw,40px);letter-spacing:-.02em;margin:0 0 8px}
h2{font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin:36px 0 12px}
.sub{color:var(--muted);margin:0;max-width:62ch}.small{font-size:13px;margin-top:12px}
.list{display:flex;flex-direction:column;gap:8px}
.row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 12px 12px 18px;background:var(--card);border:1px solid var(--line);border-radius:14px}
.row.bad{border-color:#c0392b}.info{min-width:0;display:flex;flex-direction:column}
.url{font-size:13px;color:var(--fg);opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.meta{font-size:13px;color:var(--muted)}
.row.bad .meta{color:#c0392b}.tag{font-size:11px;border:1px solid var(--line);border-radius:999px;padding:1px 7px;color:var(--muted);font-weight:500}
.btns{display:flex;gap:6px;flex:none}
.btn{display:inline-flex;align-items:center;height:34px;padding:0 13px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--fg);font:inherit;font-size:14px;font-weight:550;cursor:pointer;text-decoration:none;white-space:nowrap}
.btn:hover{border-color:var(--muted)}.btn.danger{color:#c0392b}.btn.danger:hover{border-color:#c0392b}
.row.off{opacity:.75;border-style:dashed}.btn.primary{background:var(--accent);color:var(--accent-fg);border-color:var(--accent)}
form{display:flex;gap:8px}input{flex:1;min-width:0;height:42px;padding:0 16px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--fg);font:inherit}
form .btn{height:42px}#out{margin-top:12px}.err{color:#c0392b}
@media (max-width:640px){.row{flex-direction:column;align-items:stretch}form{flex-direction:column}}`;

const JS = `
document.addEventListener('click', async e => {
  const a = e.target.closest('[data-act]');
  if (a) {
    if (a.dataset.act === 'delete' && !confirm('Delete the link for "' + a.dataset.name + '"?\\n\\nPeople who open it will see that it has been removed. The photos stay in your Google Drive, and you can restore the link later.')) return;
    a.disabled = true;
    try {
      const r = await fetch(location.origin + location.pathname, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: a.dataset.act, id: a.dataset.id, name: a.dataset.name, slug: a.dataset.slug }) });
      if (!r.ok) throw new Error((await r.json()).error);
      location.replace(location.origin + location.pathname + '?updated=' + Date.now());
    } catch (err) { alert('Could not ' + a.dataset.act + ' the link: ' + (err.message || err)); a.disabled = false; }
    return;
  }
  const b = e.target.closest('[data-copy]'); if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.copy); const t = b.textContent; b.textContent = 'Copied'; setTimeout(() => b.textContent = t, 1500); }
  catch { prompt('Copy this link:', b.dataset.copy); }
});
const f = document.getElementById('check');
if (f) f.onsubmit = async e => {
  e.preventDefault();
  const out = document.getElementById('out'), esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  out.innerHTML = '<p class="sub">Checking…</p>';
  let j;
  try {
    const r = await fetch(location.origin + location.pathname + '?check=' + encodeURIComponent(f.link.value), { credentials: 'same-origin' });
    j = await r.json();
  } catch { j = { error: 'Something went wrong. Reload the page and try again.' }; }
  if (j.error) { out.innerHTML = '<p class="err">' + esc(j.error) + '</p>'; return; }
  out.innerHTML = '<div class="row"><div class="info"><b>' + esc(j.name) + '</b><span class="url">' + esc(j.url.replace(/^https?:\\/\\//, '')) +
    '</span><span class="meta">' + j.photos + ' photos' + (j.short ? '' : ' · long link (folder is outside the main folder)') + (j.deleted ? ' · ⚠ this link is deleted, restore it below' : '') + '</span></div><div class="btns">' +
    '<button class="btn primary" data-copy="' + esc(j.url) + '">Copy link</button><a class="btn" target="_blank" rel="noopener" href="' + esc(j.url) + '">Open</a></div></div>';
};`;
