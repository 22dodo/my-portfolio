// Password-protected page for managing photo-sharing links.
//
// Set the password in Netlify: Site configuration → Environment variables →
// SHARED_PHOTOS_PASSWORD, then redeploy. The browser asks for it (any username).
//
// Add a Google Drive folder link → it gets a short link /shared-photos/<name>.
// Delete → that link stops working (the photos stay in Google Drive), and the
// site's cached copies of photos are cleared from Netlify's servers.
import { purgeCache } from "@netlify/functions";
import { createHash, timingSafeEqual } from "node:crypto";
import { FOLDER, cleanId, countPhotos, drive, getLinks, saveLinks, siteConfig, slugify } from "../../lib/photoLinks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

// Returns a Response when the request isn't allowed in, otherwise null.
async function gate(req, json) {
  const password = process.env.SHARED_PHOTOS_PASSWORD;
  if (!password) {
    return json
      ? Response.json({ error: "Not set up yet." }, { status: 503, headers: noStore })
      : page(503, `<h1>Not set up yet</h1><p class="sub">Add an environment variable named <b>SHARED_PHOTOS_PASSWORD</b> in Netlify
          (Site configuration → Environment variables), then redeploy the site.</p>`);
  }
  if (authorized(req, password)) return null;
  await new Promise((r) => setTimeout(r, 800)); // slow down password guessing
  return json
    ? Response.json({ error: "Password required." }, { status: 401, headers: noStore })
    : new Response("Password required.", {
        status: 401,
        headers: { "WWW-Authenticate": 'Basic realm="Shared photo links", charset="UTF-8"', ...noStore },
      });
}

function page(status, body) {
  return new Response(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>Photo links</title><style>${CSS}</style></head><body><main>${body}</main><script>${JS}</script></body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", ...noStore } });
}

// POST {action: "add", link, name?} or {action: "delete", slug}
export async function POST(req) {
  const denied = await gate(req, true);
  if (denied) return denied;
  const origin = new URL(req.url).origin;
  let body;
  try { body = await req.json(); } catch { body = {}; }
  const links = await getLinks(origin);

  if (body.action === "delete") {
    const next = links.filter((l) => l.slug !== body.slug);
    if (next.length === links.length) return Response.json({ error: "That link doesn't exist." }, { status: 404, headers: noStore });
    await saveLinks(next);
    // Netlify can't clear only one folder's resized copies (clearing by tag
    // misses them), so the whole site cache is cleared. Other links' photos are
    // fetched from Google again the first time someone opens them.
    let cleared = true;
    try { await purgeCache(); } catch { cleared = false; }
    return Response.json({ ok: true, cleared }, { headers: noStore });
  }

  if (body.action === "add") {
    const id = cleanId(body.link);
    if (!/^[\w-]{10,}$/.test(id)) return Response.json({ error: "That doesn't look like a Google Drive folder link." }, { status: 400, headers: noStore });
    const cfg = await siteConfig(origin);
    let folder;
    try { folder = await drive(cfg, origin, `files/${id}`, { fields: "id,name,mimeType" }); }
    catch (e) { return Response.json({ error: e.message }, { status: 400, headers: noStore }); }
    if (folder.mimeType !== FOLDER) return Response.json({ error: "That link is to a single file, not a folder." }, { status: 400, headers: noStore });

    const wanted = slugify(body.name || folder.name) || "photos";
    const sameName = links.find((l) => l.slug === wanted);
    if (sameName && sameName.id === folder.id) return Response.json({ ok: true, slug: wanted }, { headers: noStore });
    if (sameName && body.name) {
      return Response.json({ error: `The name “${wanted}” is already used by another link. Pick a different name.` }, { status: 409, headers: noStore });
    }
    let slug = wanted;
    for (let n = 2; links.some((l) => l.slug === slug); n++) slug = `${wanted}-${n}`;
    links.unshift({ slug, id: folder.id, name: folder.name, createdAt: new Date().toISOString() });
    await saveLinks(links);
    return Response.json({ ok: true, slug }, { headers: noStore });
  }

  if (body.action === "ids") {
    // Photo IDs of a link (and its albums), so the page can warm up the image cache.
    const link = links.find((l) => l.slug === body.slug);
    if (!link) return Response.json({ error: "That link doesn't exist." }, { status: 404, headers: noStore });
    const cfg = await siteConfig(origin);
    const list = async (q) => {
      const out = []; let pageToken = "";
      do {
        const params = { q, fields: "nextPageToken,files(id,mimeType)", pageSize: "1000", includeItemsFromAllDrives: "true", orderBy: "name_natural" };
        if (pageToken) params.pageToken = pageToken;
        const j = await drive(cfg, origin, "files", params);
        out.push(...j.files); pageToken = j.nextPageToken;
      } while (pageToken);
      return out;
    };
    const items = await list(`'${link.id}' in parents and trashed=false`);
    const ids = items.filter((f) => f.mimeType?.startsWith("image/")).map((f) => f.id);
    for (const sub of items.filter((f) => f.mimeType === FOLDER)) {
      (await list(`'${sub.id}' in parents and mimeType contains 'image/' and trashed=false`)).forEach((f) => ids.push(f.id));
    }
    return Response.json({ ids }, { headers: noStore });
  }

  return Response.json({ error: "Bad request." }, { status: 400, headers: noStore });
}

export async function GET(req) {
  const denied = await gate(req, false);
  if (denied) return denied;
  const url = new URL(req.url);
  const origin = url.origin;
  const [cfg, links] = await Promise.all([siteConfig(origin), getLinks(origin)]);
  const added = url.searchParams.get("added");

  const rows = await Promise.all(links.map(async (l) => {
    let meta;
    try { const n = await countPhotos(cfg, origin, l.id); meta = `${n} photo${n === 1 ? "" : "s"}`; }
    catch (e) { meta = `<span class="warn">Not working: ${esc(e.message)}</span>`; }
    const link = `${origin}/shared-photos/${l.slug}`;
    return `
    <div class="row${l.slug === added ? " fresh" : ""}">
      <div class="info">
        <b>${esc(l.name)}</b>
        <span class="url">${esc(link.replace(/^https?:\/\//, ""))}</span>
        <span class="meta">${meta}<span class="warm" data-warm-status="${esc(l.slug)}"></span></span>
      </div>
      <div class="btns">
        <button class="btn primary" data-copy="${esc(link)}">Copy link</button>
        <a class="btn" href="${esc(link)}" target="_blank" rel="noopener">Open</a>
        <a class="btn" href="https://drive.google.com/drive/folders/${esc(l.id)}" target="_blank" rel="noopener">Drive</a>
        <button class="btn" data-warm="${esc(l.slug)}" title="Load every photo once so they open fast for everyone">Prepare</button>
        <button class="btn danger" data-delete="${esc(l.slug)}" data-name="${esc(l.name)}">Delete</button>
      </div>
    </div>`;
  }));

  return page(200, `
    <h1>Photo links</h1>
    <p class="sub">Add a Google Drive folder to get a link people can use to view and download its photos.
      In Drive, share the folder as <b>Anyone with the link → Viewer</b> first.</p>
    <h2>Add a link</h2>
    <form id="add">
      <input name="link" placeholder="Google Drive folder link" required autocomplete="off" spellcheck="false">
      <input name="name" class="short" placeholder="Name in link (optional)" autocomplete="off" spellcheck="false">
      <button class="btn primary">Add</button>
    </form>
    <p class="sub small">The link uses the folder's name, e.g. ${esc(origin.replace(/^https?:\/\//, ""))}/shared-photos/<b>wallpaper</b>.</p>
    <div id="msg"></div>
    <h2>Active links (${links.length})</h2>
    <div class="list">${rows.join("") || '<p class="sub">No links yet. Add one above.</p>'}</div>`);
}

const CSS = `
:root{--bg:#f7f6f3;--fg:#1d1b19;--muted:#77716a;--line:#e6e2dc;--card:#fff;--accent:#1d1b19;--accent-fg:#fff;--blue:#2f6fed;color-scheme:light dark}
@media (prefers-color-scheme:dark){:root{--bg:#131211;--fg:#f1eee9;--muted:#9a948c;--line:#2a2826;--card:#1c1b19;--accent:#f1eee9;--accent-fg:#131211}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;-webkit-font-smoothing:antialiased}
main{max-width:860px;margin:0 auto;padding:44px 20px 80px}h1{font-size:clamp(28px,4vw,40px);letter-spacing:-.02em;margin:0 0 8px}
h2{font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin:36px 0 12px}
.sub{color:var(--muted);margin:0;max-width:62ch}.small{font-size:13px;margin-top:10px}
.list{display:flex;flex-direction:column;gap:8px}
.row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 12px 12px 18px;background:var(--card);border:1px solid var(--line);border-radius:14px}
.row.fresh{border-color:var(--blue)}.info{min-width:0;display:flex;flex-direction:column}
.url{font-size:13px;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.meta{font-size:13px;color:var(--muted)}.warn{color:#c0392b}
.btns{display:flex;gap:6px;flex:none}
.btn{display:inline-flex;align-items:center;height:34px;padding:0 13px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--fg);font:inherit;font-size:14px;font-weight:550;cursor:pointer;text-decoration:none;white-space:nowrap}
.btn:hover{border-color:var(--muted)}.btn.primary{background:var(--accent);color:var(--accent-fg);border-color:var(--accent)}
.warm{margin-left:6px}.btn.danger{color:#c0392b}.btn.danger:hover{border-color:#c0392b}.btn:disabled{opacity:.5}
form{display:flex;gap:8px}input{flex:1;min-width:0;height:42px;padding:0 16px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--fg);font:inherit}
input.short{flex:0 1 220px}form .btn{height:42px;padding:0 20px}#msg{margin-top:10px}.err{color:#c0392b;margin:0}
@media (max-width:640px){.row{flex-direction:column;align-items:stretch}.btns{flex-wrap:wrap}form{flex-direction:column}input.short{flex:1}}`;

const JS = `
const here = location.origin + location.pathname;
const post = async (data) => {
  const r = await fetch(here, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const j = await r.json().catch(() => ({ error: 'Something went wrong.' }));
  if (!r.ok) throw new Error(j.error || 'Something went wrong.');
  return j;
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// Warm-up: load each photo through the same cached addresses the photo page uses,
// so the first visitors don't wait for Google.
const img = (id, size, q) => '/.netlify/images?url=' + encodeURIComponent('/photo-links/img/' + id + '/' + size) + '&q=' + q;
const loadImg = src => new Promise(res => { const i = new Image(); i.onload = i.onerror = res; i.src = src; });
async function warm(slug) {
  const status = document.querySelector('[data-warm-status="' + slug + '"]');
  const btn = document.querySelector('[data-warm="' + slug + '"]');
  if (btn) btn.disabled = true;
  try {
    const { ids } = await post({ action: 'ids', slug });
    const jobs = ids.flatMap(id => [img(id, 'h480', 75), img(id, 's1600', 85), img(id, 's2048', 85), img(id, 's2560', 85)]);
    let done = 0, next = 0;
    const tick = () => { status.textContent = ' · preparing photos ' + Math.round(done / jobs.length * 100) + '% (keep this page open)'; };
    tick();
    await Promise.all(Array.from({ length: 4 }, async () => { while (next < jobs.length) { await loadImg(jobs[next++]); done++; tick(); } }));
    status.textContent = ' · ready, photos open fast';
  } catch (err) { if (status) status.textContent = ' · ' + err.message; }
  if (btn) btn.disabled = false;
}
const addedSlug = new URLSearchParams(location.search).get('added');
if (addedSlug) warm(addedSlug);

document.addEventListener('click', async e => {
  const w = e.target.closest('[data-warm]');
  if (w) { warm(w.dataset.warm); return; }
  const d = e.target.closest('[data-delete]');
  if (d) {
    if (!confirm('Delete the link for "' + d.dataset.name + '"? It will stop working straight away, and copies of its photos saved on Netlify are cleared. The photos stay in your Google Drive.\\n\\nOther links will load a little slower the first time afterwards (use Prepare to speed them up again).')) return;
    d.disabled = true;
    try {
      const r = await post({ action: 'delete', slug: d.dataset.delete });
      if (r && r.cleared === false) alert('Link deleted, but Netlify could not clear the saved copies of its photos right now. Redeploying the site in Netlify clears them.');
      location.replace(here);
    }
    catch (err) { alert(err.message); d.disabled = false; }
    return;
  }
  const b = e.target.closest('[data-copy]'); if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.copy); const t = b.textContent; b.textContent = 'Copied'; setTimeout(() => b.textContent = t, 1500); }
  catch { prompt('Copy this link:', b.dataset.copy); }
});
const f = document.getElementById('add');
if (f) f.onsubmit = async e => {
  e.preventDefault();
  const msg = document.getElementById('msg'), btn = f.querySelector('button');
  btn.disabled = true; msg.innerHTML = '<p class="sub">Checking the folder…</p>';
  try { const j = await post({ action: 'add', link: f.link.value, name: f.elements.name.value }); location.replace(here + '?added=' + encodeURIComponent(j.slug)); }
  catch (err) { msg.innerHTML = '<p class="err">' + esc(err.message) + '</p>'; btn.disabled = false; }
};`;
