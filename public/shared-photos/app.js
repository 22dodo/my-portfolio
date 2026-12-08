(() => {
  'use strict';

  const C = Object.assign({ siteTitle: 'Photos', tagline: '', apiKey: '', rootFolderId: '', clientId: '' }, window.PHOTO_CONFIG || {});
  // Accept a full Drive link, an ?id= link, or an ID with ?usp=… pasted on the end.
  const cleanId = v => String(v || '').trim().replace(/^.*\/folders\//, '').replace(/^.*[?&]id=/, '').replace(/[?#&/].*$/, '');
  // Which folder to show: ?folder=<id or Drive link>, ?s=<name from config.shares>, else config.rootFolderId.
  // ?new (or no folder at all) shows the page for making a share link.
  const QS = new URLSearchParams(location.search);
  const slugify = n => String(n).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  // The page lives in a directory (e.g. /shared-photos/); anything after it is a folder name: /shared-photos/heffron
  const BASE = new URL('.', document.currentScript.src).pathname;
  const SLUG = location.pathname.startsWith(BASE) ? slugify(decodeURIComponent(location.pathname.slice(BASE.length))) : '';
  const SHARES = C.shares || {};
  const LINK_FOLDER = cleanId(QS.get('folder') || (QS.get('s') && SHARES[QS.get('s')]) || '');
  if (QS.has('new') && C.adminUrl) location.replace(C.adminUrl); // link making lives behind a password
  const MAKER = !!C.apiKey && !C.adminUrl && (QS.has('new') || (!LINK_FOLDER && !SLUG && !cleanId(C.rootFolderId)));
  const MAIN_FOLDER = cleanId(C.rootFolderId);
  C.rootFolderId = LINK_FOLDER || MAIN_FOLDER;
  const DEMO = !C.apiKey || (!C.rootFolderId && !MAKER);
  // hideIndex: the plain address doesn't list anything; people need a folder's own link.
  const HIDDEN = !!C.hideIndex && !DEMO && !MAKER && !LINK_FOLDER && !SLUG;
  const API = 'https://www.googleapis.com/drive/v3';
  const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
  const FOLDER = 'application/vnd.google-apps.folder';
  const JSZIP = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
  const GIS = 'https://accounts.google.com/gsi/client';
  const TOUCH = matchMedia('(hover: none)').matches;
  const THUMB_H = 480;
  // Viewer size: as sharp as this screen can show (long edge × pixel density), capped.
  // Smaller than the original, so it loads fast; zooming in loads the original.
  // On the live site, images go through the site's cached image endpoint (imageProxy)
  // and Netlify Image CDN (WebP/AVIF). Locally they come straight from Google.
  const PROXY = C.imageProxy && !/^(localhost|127\.|\[::1\])/.test(location.hostname) ? C.imageProxy : '';
  const cdn = (id, size, q) => `/.netlify/images?url=${encodeURIComponent(`${PROXY}/${id}/${size}`)}&q=${q}`;
  const LARGE_PX = (px => px <= 1600 ? 1600 : px <= 2048 ? 2048 : 2560)(Math.max(screen.width, screen.height) * (devicePixelRatio || 1)); // a few fixed sizes, so cached copies are shared

  // ---------- helpers ----------
  const $ = (s, el = document) => el.querySelector(s);
  const app = $('#app');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtSize = b => !b ? '' : b < 1e6 ? Math.round(b / 1e3) + ' KB' : b < 1e9 ? (b / 1e6).toFixed(1) + ' MB' : (b / 1e9).toFixed(2) + ' GB';
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const sumSize = ps => ps.reduce((s, p) => s + (p.size || 0), 0);
  const fmtDate = d => { const t = d && new Date(d); return t && !isNaN(t) ? t.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
  const scripts = {};
  const loadScript = src => scripts[src] ||= new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.async = true; s.onload = res;
    s.onerror = () => { delete scripts[src]; rej(new Error('Could not load ' + src)); };
    document.head.append(s);
  });
  async function pool(items, n, fn) {
    let i = 0;
    await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) { const k = i++; await fn(items[k], k); }
    }));
  }

  const ICON = {
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0-5-5m5 5 5-5M5 21h14"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m0 0L8 7m4-4 4 4M7 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17 19 7"/></svg>',
    select: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V9m0 0-5 5m5-5 5 5M5 3h14"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    drive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6m0-6-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
  };

  // ---------- owner sign-in (optional) ----------
  const auth = (() => {
    try { const s = JSON.parse(sessionStorage.getItem('photo-owner') || 'null'); if (s && s.exp > Date.now() + 60e3) return s; } catch {}
    return { token: null, exp: 0 };
  })();
  const isOwner = () => !DEMO && !!auth.token && auth.exp > Date.now();
  let tokenClient = null;
  if (C.clientId && !DEMO) loadScript(GIS).catch(() => {});

  function signIn() {
    if (!window.google?.accounts?.oauth2) { toast('Google sign-in is still loading. Try again in a moment.').done(); loadScript(GIS).catch(() => {}); return; }
    tokenClient ||= google.accounts.oauth2.initTokenClient({
      client_id: C.clientId,
      scope: 'https://www.googleapis.com/auth/drive',
      callback: async r => {
        if (r.error) return toast('Sign-in failed: ' + r.error).error();
        auth.token = r.access_token; auth.exp = Date.now() + (r.expires_in - 60) * 1000;
        try {
          if (!(await src.canEdit())) { signOut(true); return toast("That Google account can't edit this folder.").error(); }
        } catch (e) { signOut(true); return toast(e.message).error(); }
        sessionStorage.setItem('photo-owner', JSON.stringify(auth));
        toast('Signed in. You can now upload and manage photos.').done();
        refresh();
      },
    });
    tokenClient.requestAccessToken();
  }
  function signOut(quiet) {
    if (auth.token && window.google?.accounts?.oauth2) google.accounts.oauth2.revoke(auth.token, () => {});
    auth.token = null; auth.exp = 0; sessionStorage.removeItem('photo-owner');
    if (!quiet) refresh();
  }

  // ---------- Google Drive data source ----------
  function driveSource() {
    let root = C.rootFolderId;
    let albumsP = null, noAlbums = false;
    const photosP = new Map();

    async function apiError(r) {
      let msg = `Google Drive returned ${r.status}.`;
      try { const j = await r.json(); if (j.error?.message) msg = j.error.message; } catch {}
      if (r.status === 404) msg = LINK_FOLDER || MAKER
        ? 'This folder can\u2019t be found. It may have been removed, or it isn\u2019t shared as \u201cAnyone with the link\u201d.'
        : 'Folder not found. Check rootFolderId in config.js and that the folder is shared as "Anyone with the link".';
      else if (r.status === 403 && /API has not been used|disabled/i.test(msg)) msg = 'The Google Drive API is not enabled for this API key. Enable it in Google Cloud Console.';
      else if (r.status === 400 && /API key/i.test(msg)) msg = 'The API key in config.js is not valid.';
      else if (r.status === 403 && /referer|referrer/i.test(msg)) msg = "This website's address isn't allowed for the API key. Add it under the key's website restrictions.";
      return new Error(msg);
    }
    async function req(path, params = {}, init = {}, base = API) {
      const p = new URLSearchParams({ supportsAllDrives: 'true', ...params });
      const headers = { ...(init.headers || {}) };
      if (isOwner()) headers.Authorization = 'Bearer ' + auth.token; else p.set('key', C.apiKey);
      const r = await fetch(`${base}/${path}?${p}`, { ...init, headers });
      if (!r.ok) throw await apiError(r);
      return r.status === 204 ? null : r.json();
    }
    async function list(q, fields) {
      const out = []; let pageToken = '';
      do {
        const params = { q, fields: `nextPageToken,files(${fields})`, pageSize: '1000', orderBy: 'name_natural', includeItemsFromAllDrives: 'true' };
        if (pageToken) params.pageToken = pageToken;
        const j = await req('files', params);
        out.push(...j.files); pageToken = j.nextPageToken;
      } while (pageToken);
      return out;
    }
    const exifDate = t => t && /^\d{4}:\d\d:\d\d/.test(t) ? t.replace(/^(\d{4}):(\d\d):(\d\d) /, '$1-$2-$3T') : null;
    function fromDrive(f) {
      const m = f.imageMediaMetadata || {};
      let w = m.width || 4, h = m.height || 3;
      if (m.rotation === 1 || m.rotation === 3) [w, h] = [h, w];
      // Prefer the signed thumbnail link the API returns; fall back to the public lh3 path.
      const tl = f.thumbnailLink ? f.thumbnailLink.replace(/=s\d+$/, '') : null;
      const lh = `https://lh3.googleusercontent.com/d/${f.id}`;
      return {
        id: f.id, name: f.name, w, h, size: +f.size || 0, type: f.mimeType,
        date: exifDate(m.time) || f.createdTime,
        thumb: px => PROXY ? cdn(f.id, `h${px}`, 75) : tl ? `${tl}=h${px}` : `${lh}=h${px}`,
        thumbAlt: px => `${lh}=h${px}`,
        full: PROXY ? cdn(f.id, `s${LARGE_PX}`, 85) : tl ? `${tl}=s${LARGE_PX}` : `${lh}=s${LARGE_PX}`,
        fullAlt: `${lh}=s${LARGE_PX}`,
        blobUrl: `${API}/files/${f.id}?alt=media&supportsAllDrives=true&key=${encodeURIComponent(C.apiKey)}`,
        directUrl: `https://drive.usercontent.google.com/download?id=${f.id}&export=download`,
      };
    }
    function photos(id) {
      if (!photosP.has(id)) {
        const pr = list(`'${id}' in parents and mimeType contains 'image/' and trashed=false`,
          'id,name,mimeType,size,createdTime,thumbnailLink,imageMediaMetadata(width,height,rotation,time)').then(fs => fs.map(fromDrive));
        pr.catch(() => photosP.delete(id));
        photosP.set(id, pr);
      }
      return photosP.get(id);
    }
    function albums() {
      if (noAlbums) return Promise.resolve([]);
      if (!albumsP) {
        albumsP = list(`'${root}' in parents and mimeType='${FOLDER}' and trashed=false`, 'id,name')
          .then(fs => Promise.all(fs.map(async f => ({ id: f.id, name: f.name, photos: await photos(f.id) }))));
        albumsP.catch(() => { albumsP = null; });
      }
      return albumsP;
    }
    async function folder(id) {
      if (id === root) return { id, name: 'More photos', isRoot: true };
      const a = (await albums()).find(a => a.id === id);
      if (!a) throw new Error('This album doesn\u2019t exist or has been removed.');
      return { id, name: a.name };
    }
    async function upload(file, parent, onProgress) {
      const type = file.type || 'application/octet-stream';
      const init = await fetch(`${UPLOAD}/files?uploadType=resumable&supportsAllDrives=true&fields=id`, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + auth.token, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': type },
        body: JSON.stringify({ name: file.name, parents: [parent] }),
      });
      if (!init.ok) throw await apiError(init);
      const loc = init.headers.get('Location');
      return new Promise((res, rej) => {
        const xhr = new XMLHttpRequest();
        if (loc) {
          xhr.open('PUT', loc);
          xhr.setRequestHeader('Content-Type', type);
        } else {
          // Fallback when the Location header isn't exposed: single multipart request.
          xhr.open('POST', `${UPLOAD}/files?uploadType=multipart&supportsAllDrives=true&fields=id`);
          xhr.setRequestHeader('Authorization', 'Bearer ' + auth.token);
        }
        xhr.upload.onprogress = e => e.lengthComputable && onProgress(e.loaded / e.total);
        xhr.onload = () => xhr.status < 300 ? res() : rej(new Error(`Upload of ${file.name} failed (${xhr.status})`));
        xhr.onerror = () => rej(new Error(`Upload of ${file.name} failed (network)`));
        if (loc) xhr.send(file);
        else {
          const form = new FormData();
          form.append('metadata', new Blob([JSON.stringify({ name: file.name, parents: [parent] })], { type: 'application/json' }));
          form.append('file', file);
          xhr.send(form);
        }
      });
    }
    async function info(id) {
      const f = await req(`files/${id}`, { fields: 'id,name,mimeType' });
      if (f.mimeType !== FOLDER) throw new Error('That link is to a single file, not a folder. Share the folder that contains the photos.');
      return f;
    }
    // Folders (or Drive shortcuts to folders) directly inside the configured folder,
    // each reachable at <site>/<slug of its name>.
    async function shares() {
      const fs = await list(`'${C.rootFolderId}' in parents and (mimeType='${FOLDER}' or mimeType='application/vnd.google-apps.shortcut') and trashed=false`,
        'id,name,mimeType,shortcutDetails(targetId,targetMimeType)');
      return fs.filter(f => f.mimeType === FOLDER || f.shortcutDetails?.targetMimeType === FOLDER)
        .map(f => ({ id: f.mimeType === FOLDER ? f.id : f.shortcutDetails.targetId, name: f.name, slug: slugify(f.name) }));
    }
    return {
      get root() { return root; },
      setRoot(id, opts = {}) { root = id; albumsP = null; photosP.clear(); noAlbums = !!opts.noAlbums; },
      shares, albums, photos, folder, upload, info,
      driveUrl: id => `https://drive.google.com/drive/folders/${id}`,
      invalidate(id) { if (id) photosP.delete(id); else photosP.clear(); albumsP = null; },
      async canEdit() { const f = await req(`files/${root}`, { fields: 'capabilities(canAddChildren)' }); return !!f.capabilities?.canAddChildren; },
      createAlbum: name => req('files', { fields: 'id' }, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, mimeType: FOLDER, parents: [root] }) }),
      trash: id => req(`files/${id}`, { fields: 'id' }, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) }),
    };
  }

  // ---------- demo data source (no config yet) ----------
  function demoSource() {
    const shapes = [[3, 2], [2, 3], [4, 3], [16, 9], [3, 2], [1, 1], [3, 4], [3, 2], [5, 4]];
    const make = (slug, ids) => ids.map((n, i) => {
      const [a, b] = shapes[(n + i) % shapes.length];
      const W = a >= b ? 1800 : Math.round(1800 * a / b), H = a >= b ? Math.round(1800 * b / a) : 1800;
      const full = `https://picsum.photos/id/${n}/${W}/${H}`;
      return {
        id: `${slug}-${n}`, name: `${slug}-${String(i + 1).padStart(2, '0')}.jpg`, w: W, h: H, size: Math.round(W * H * 0.32), type: 'image/jpeg',
        date: new Date(2026, 9, 3 + i).toISOString(),
        thumb: px => `https://picsum.photos/id/${n}/${Math.round(px * W / H)}/${px}`,
        full, blobUrl: full,
      };
    });
    const data = [
      { id: 'weekend-trip', name: 'Weekend trip', photos: make('trip', [10, 11, 15, 16, 17, 18, 28, 29, 37, 41, 43, 47, 54]) },
      { id: 'around-town', name: 'Around town', photos: make('town', [20, 24, 26, 42, 48, 49, 57, 58, 60, 64]) },
      { id: 'favourites', name: 'Favourites', photos: make('fav', [100, 101, 102, 103, 104, 106, 107, 108, 109]) },
    ];
    return {
      root: 'demo-root',
      albums: async () => data,
      photos: async id => data.find(a => a.id === id)?.photos || [],
      folder: async id => { const a = data.find(a => a.id === id); if (!a) throw new Error('This album doesn\u2019t exist.'); return a; },
      invalidate() {},
    };
  }

  const src = DEMO ? demoSource() : driveSource();

  // ---------- toasts ----------
  function toast(msg) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<div class="msg"></div>';
    const m = el.firstChild;
    m.textContent = msg;
    $('#toasts').append(el);
    let timer;
    const close = (ms = 0) => { clearTimeout(timer); timer = setTimeout(() => el.remove(), ms); };
    return {
      set(text, frac) {
        m.textContent = text;
        if (frac != null) {
          if (!el.querySelector('.bar')) el.insertAdjacentHTML('beforeend', '<div class="bar"><b></b></div>');
          el.querySelector('.bar b').style.width = Math.round(frac * 100) + '%';
        }
        return this;
      },
      done(text) { if (text) m.textContent = text; el.querySelector('.bar')?.remove(); close(3200); return this; },
      error(text) { if (text) m.textContent = text; el.classList.add('err'); el.querySelector('.bar')?.remove(); close(7000); return this; },
      action(text, label, fn) {
        m.textContent = text; el.querySelector('.bar')?.remove();
        const b = Object.assign(document.createElement('button'), { className: 'toast-act', textContent: label });
        b.onclick = () => { b.disabled = true; fn(); };
        el.append(b); close(30000); return this;
      },
      close() { close(0); },
    };
  }

  // ---------- downloads ----------
  // On phones, Safari only opens the share sheet ("Save Image") straight after a tap,
  // so the file must already be downloaded when the tap happens. We fetch it ahead of
  // time and keep the button in a "preparing" state until it's ready.
  const SHARE_MAX = 6;
  const blobCache = new Map();
  const blobReady = new Set();
  function getBlob(p) {
    if (!blobCache.has(p.id)) {
      const headers = isOwner() ? { Authorization: 'Bearer ' + auth.token } : {};
      const pr = fetch(p.blobUrl, { headers }).then(r => { if (!r.ok) throw new Error('Download failed (' + r.status + ')'); return r.blob(); });
      pr.then(() => { if (blobCache.get(p.id) === pr) blobReady.add(p.id); }, () => blobCache.delete(p.id));
      blobCache.set(p.id, pr);
      if (blobCache.size > SHARE_MAX + 2) { const k = blobCache.keys().next().value; blobCache.delete(k); blobReady.delete(k); }
    }
    return blobCache.get(p.id);
  }
  const toFile = (p, blob) => new File([blob], p.name, { type: blob.type || p.type || 'image/jpeg' });
  function setPreparing(btn, on) { btn.classList.toggle('preparing', on); btn.setAttribute('aria-busy', on); }
  function saveBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60e3);
  }
  async function downloadOne(p) {
    const t = toast(`Downloading ${p.name}…`);
    try {
      // Safari only opens the share sheet right after a tap. If the file still has to
      // download, the tap has expired by the time it arrives, so ask for one more tap.
      const wasReady = blobReady.has(p.id);
      const blob = await getBlob(p);
      // On phones, the share sheet offers "Save Image" straight to the photo library.
      if (TOUCH && navigator.canShare) {
        const file = toFile(p, blob);
        if (navigator.canShare({ files: [file] })) {
          const share = async () => {
            try { await navigator.share({ files: [file] }); t.close(); return true; }
            catch (e) { if (e.name === 'AbortError') { t.close(); return true; } return false; }
          };
          if (wasReady && await share()) return;
          t.action(`${p.name} is ready`, 'Save photo', async () => { if (!(await share())) { saveBlob(blob, p.name); t.done(`Downloaded ${p.name}`); } });
          return;
        }
      }
      saveBlob(blob, p.name);
      t.done(`Downloaded ${p.name}`);
    } catch (e) {
      t.close();
      if (p.directUrl) location.href = p.directUrl;
      else toast(e.message).error();
    }
  }
  async function downloadMany(photos, zipName) {
    if (!photos.length) return;
    if (photos.length === 1) return downloadOne(photos[0]);
    if (TOUCH && navigator.canShare && photos.length <= SHARE_MAX && photos.every(p => blobReady.has(p.id))) {
      const files = await Promise.all(photos.map(async p => toFile(p, await getBlob(p))));
      if (navigator.canShare({ files })) {
        try { await navigator.share({ files }); return; }
        catch (e) { if (e.name === 'AbortError') return; }
      }
    }
    const t = toast(`Preparing ${plural(photos.length, 'photo')}…`).set(`Fetching 0 of ${photos.length}`, 0);
    try {
      await loadScript(JSZIP);
      const zip = new JSZip();
      const used = new Map();
      const names = photos.map(p => {
        const n = used.get(p.name) || 0; used.set(p.name, n + 1);
        return n ? p.name.replace(/(\.[^.]*)?$/, ` (${n})$1`) : p.name;
      });
      let done = 0, failed = 0;
      await pool(photos, 4, async (p, i) => {
        try { zip.file(names[i], await getBlob(p), { binary: true }); }
        catch { failed++; }
        done++;
        t.set(`Fetching ${done} of ${photos.length}`, done / photos.length * 0.8);
      });
      blobCache.clear();
      const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE', streamFiles: true },
        m => t.set('Building zip…', 0.8 + m.percent / 500));
      saveBlob(blob, `${zipName.replace(/[\\/:*?"<>|]+/g, '-')}.zip`);
      t.done(failed ? `Downloaded, but ${plural(failed, 'photo')} couldn't be fetched.` : `Downloaded ${plural(photos.length - failed, 'photo')}.`);
    } catch (e) {
      t.error('Download failed: ' + e.message);
    }
  }
  async function shareLink(title) {
    const url = location.href;
    if (TOUCH && navigator.share) { try { await navigator.share({ title, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); toast('Link copied to clipboard').done(); }
    catch { prompt('Copy this link:', url); }
  }

  // ---------- links inside the page ----------
  let rootIsHome = false; // the shared folder has no subfolders: show its photos on the home page
  const albumHash = id => id === src.root && rootIsHome ? '#/' : `#/a/${id}`;
  const photoHash = (id, pid) => id === src.root && rootIsHome ? `#/p/${pid}` : `#/a/${id}/${pid}`;

  // ---------- rendering ----------
  let view = { albumId: null, photos: [], name: '' };
  const selected = new Set();

  const loading = () => { app.innerHTML = '<div class="state"><div class="spinner"></div>Loading photos…</div>'; };
  function renderError(e) {
    console.error(e);
    app.innerHTML = `<div class="page-head"><a class="back" href="#/">${ICON.back} All albums</a></div>
      <div class="state"><h2>Couldn't load photos</h2><p>${esc(e.message)}</p></div>`;
  }
  function renderFooter() {
    const f = $('#footer');
    const parts = [DEMO ? 'Demo mode' : 'Photos stored on Google Drive'];
    let owner = '';
    if (!DEMO && C.clientId) owner = isOwner()
      ? '<span>Signed in as owner</span><button class="linkbtn" data-act="signout">Sign out</button>'
      : '<button class="linkbtn" data-act="signin">Owner sign-in</button>';
    f.innerHTML = `<span>${esc(parts.join(''))}</span>${owner}`;
  }

  function tileHTML(p, i, albumId) {
    const r = Math.max(0.4, Math.min(3, p.w / p.h)).toFixed(4);
    const alt = p.thumbAlt ? ` data-alt="${esc(p.thumbAlt(THUMB_H))}"` : '';
    return `<a class="tile${selected.has(p.id) ? ' sel' : ''}" href="${photoHash(albumId, p.id)}" data-i="${i}" style="--r:${r}">
      <i></i><img loading="lazy" decoding="async" src="${esc(p.thumb(THUMB_H))}"${alt} alt="${esc(p.name)}">
      <button class="check" data-act="check" aria-label="Select ${esc(p.name)}">${ICON.check}</button></a>`;
  }

  async function renderHome() {
    loading();
    document.title = C.siteTitle;
    const [albums, rootPhotos] = await Promise.all([src.albums(), src.photos(src.root)]);
    const owner = isOwner();
    const shown = owner ? albums : albums.filter(a => a.photos.length);
    if (!shown.length && !owner) {
      if (rootPhotos.length) { rootIsHome = true; return renderAlbum(src.root); }
      app.innerHTML = `<header class="page-head"><h1>${esc(C.siteTitle)}</h1></header><div class="state"><h2>No photos yet</h2><p>Add photos or folders to your shared Google Drive folder and they'll appear here.</p></div>`;
      return;
    }
    const cards = shown.map(a => ({ ...a, href: `#/a/${a.id}` }));
    if (rootPhotos.length) cards.push({ id: src.root, name: 'More photos', photos: rootPhotos, href: `#/a/${src.root}` });
    const total = cards.reduce((s, a) => s + a.photos.length, 0);
    app.innerHTML = `
      <header class="page-head">
        <h1>${esc(C.siteTitle)}</h1>
        ${C.tagline ? `<p class="tagline">${esc(C.tagline)}</p>` : ''}
        <div class="meta">${plural(cards.length, 'album')} · ${plural(total, 'photo')}</div>
      </header>
      <section class="albums">
        ${cards.map(a => {
          const c = a.photos[0];
          return `<a class="album-card" href="${a.href}">
            <div class="cover">${c ? `<img loading="lazy" src="${esc(c.thumb(600))}"${c.thumbAlt ? ` data-alt="${esc(c.thumbAlt(600))}"` : ''} alt="">` : '<div class="empty">Empty album</div>'}</div>
            <h3>${esc(a.name)}</h3><p>${plural(a.photos.length, 'photo')}</p></a>`;
        }).join('')}
        ${owner ? `<a class="album-card new" href="#" data-act="new-album"><div class="cover">${ICON.plus}</div><h3>New album</h3><p>Creates a folder in Drive</p></a>` : ''}
      </section>`;
  }

  async function renderAlbum(id) {
    loading();
    const [info, photos] = await Promise.all([src.folder(id), src.photos(id)]);
    const albums = await src.albums();
    const hasHome = info.isRoot ? albums.some(a => a.photos.length) || isOwner() : true;
    const name = info.isRoot && !hasHome ? C.siteTitle : info.name;
    view = { albumId: id, photos, name };
    selected.clear();
    document.title = name === C.siteTitle ? name : `${name} · ${C.siteTitle}`;
    const size = sumSize(photos);
    const owner = isOwner();
    app.innerHTML = `
      <header class="page-head">
        ${hasHome ? `<a class="back" href="#/">${ICON.back} All albums</a>` : ''}
        <h1>${esc(name)}</h1>
        ${!hasHome && C.tagline ? `<p class="tagline">${esc(C.tagline)}</p>` : ''}
        <div class="meta">${plural(photos.length, 'photo')}${size ? ' · ' + fmtSize(size) : ''}</div>
        <div class="actions">
          ${photos.length ? `<button class="btn primary" data-act="dl-all">${ICON.download} Download all${size ? ` <span class="sub">${fmtSize(size)}</span>` : ''}</button>
          <button class="btn" data-act="select">${ICON.select} Select</button>` : ''}
          <button class="btn" data-act="share-album">${ICON.share} Share album</button>
          ${owner ? `<button class="btn" data-act="upload">${ICON.upload} Upload photos</button>` : ''}
        </div>
      </header>
      ${photos.length
        ? `<section class="grid" id="grid">${photos.map((p, i) => tileHTML(p, i, id)).join('')}</section>`
        : `<div class="state"><h2>This album is empty</h2><p>${owner ? 'Click “Upload photos” or drop images onto this page.' : 'Check back soon.'}</p></div>`}`;
    app.classList.remove('selecting');
    updateSelbar();
  }

  // Fade in thumbnails. Google throttles bursts of image requests (HTTP 429), so on an
  // error retry with backoff, alternating between the two thumbnail addresses.
  document.addEventListener('load', e => { if (e.target.tagName === 'IMG' && e.target.closest('.tile')) e.target.classList.add('in'); }, true);
  document.addEventListener('error', e => {
    const img = e.target;
    if (img.tagName !== 'IMG' || !img.dataset.alt) return;
    const n = +(img.dataset.tries || 0);
    if (n >= 5) return;
    img.dataset.tries = n + 1;
    img.dataset.main ||= img.src;
    const next = n % 2 ? img.dataset.main : img.dataset.alt;
    setTimeout(() => { if (img.isConnected) img.src = next; }, 800 * 2 ** n + Math.random() * 400);
  }, true);

  // ---------- selection ----------
  function setSelecting(on) {
    app.classList.toggle('selecting', on);
    if (!on) { selected.clear(); app.querySelectorAll('.tile.sel').forEach(t => t.classList.remove('sel')); }
    updateSelbar();
  }
  function toggleSel(tile) {
    const p = view.photos[+tile.dataset.i];
    if (selected.has(p.id)) selected.delete(p.id); else selected.add(p.id);
    tile.classList.toggle('sel', selected.has(p.id));
    if (!app.classList.contains('selecting')) app.classList.add('selecting');
    updateSelbar();
  }
  function updateSelbar() {
    const on = app.classList.contains('selecting');
    $('#selbar').hidden = !on;
    if (!on) return;
    const ps = view.photos.filter(p => selected.has(p.id));
    $('#sel-count').textContent = `${selected.size} selected`;
    const b = $('#sel-dl');
    b.innerHTML = `${ICON.download} Download${ps.length ? ` <span class="sub">${fmtSize(sumSize(ps))}</span>` : ''}`;
    b.disabled = !ps.length;
    if (TOUCH && ps.length && ps.length <= SHARE_MAX) {
      const pending = ps.filter(p => !blobReady.has(p.id));
      setPreparing(b, pending.length > 0);
      if (pending.length) {
        b.innerHTML = `<span class="spin"></span> Preparing ${ps.length - pending.length} of ${ps.length}`;
        pending.forEach(p => getBlob(p).then(() => { if (selected.has(p.id)) updateSelbar(); }, () => {}));
      }
    } else setPreparing(b, false);
    $('#sel-all').textContent = selected.size === view.photos.length ? 'Select none' : 'Select all';
  }
  $('#sel-cancel').onclick = () => setSelecting(false);
  $('#sel-all').onclick = () => {
    const all = selected.size !== view.photos.length;
    view.photos.forEach(p => all ? selected.add(p.id) : selected.delete(p.id));
    app.querySelectorAll('.tile').forEach(t => t.classList.toggle('sel', all));
    updateSelbar();
  };
  $('#sel-dl').onclick = () => downloadMany(view.photos.filter(p => selected.has(p.id)), `${view.name} (selected)`);

  // ---------- lightbox ----------
  const lb = { el: $('#lb'), img: $('#lb-img'), i: -1, token: 0 };
  $('#lb-dl').innerHTML = `${ICON.download}<span class="label">Download</span>`;
  $('#lb-dl').classList.add('primary');
  $('#lb-share').innerHTML = `${ICON.share}<span class="label">Share</span>`;
  $('#lb-trash').innerHTML = ICON.trash; $('#lb-trash').classList.add('icon');
  $('#lb-close').innerHTML = ICON.close; $('#lb-close').classList.add('icon');
  $('#lb-prev').innerHTML = ICON.left; $('#lb-next').innerHTML = ICON.right;

  const VIEWABLE = /^image\/(jpeg|png|webp|gif|avif)$/;
  function setLbImage(url, original) {
    lb.img.src = url;
    lb.img.classList.remove('loading');
    lb.original = !!original;
    $('#lb-stage').classList.toggle('can-zoom', true);
  }
  // Load the untouched original through the Drive API (not throttled like the image CDN).
  function loadOriginal(p, token) {
    if (lb.original || lb.origLoading === token || (p.type && !VIEWABLE.test(p.type))) return Promise.resolve();
    lb.origLoading = token;
    $('#lb-res').textContent = ' · loading full resolution…';
    return getBlob(p).then(b => {
      if (token !== lb.token) return;
      if (lb.objUrl) URL.revokeObjectURL(lb.objUrl);
      lb.objUrl = URL.createObjectURL(b);
      setLbImage(lb.objUrl, true);
      $('#lb-res').textContent = ' · full resolution';
    }).catch(() => { if (token === lb.token) $('#lb-res').textContent = ''; });
  }
  // Large versions already requested, so moving between photos is instant.
  const prefetched = new Map();
  function prefetch(p) {
    if (!p || prefetched.has(p.id)) return;
    const im = new Image();
    im.decoding = 'async';
    im.src = p.full;
    prefetched.set(p.id, im);
    if (prefetched.size > 12) prefetched.delete(prefetched.keys().next().value);
  }
  function showPhoto(i) {
    const p = view.photos[i];
    if (!p) return;
    setZoom(false);
    lb.i = i;
    const token = ++lb.token;
    lb.original = false;
    lb.el.hidden = false;
    document.body.classList.add('lb-open');
    $('#lb-name').textContent = p.name;
    $('#lb-meta').innerHTML = esc([`${i + 1} of ${view.photos.length}`, fmtDate(p.date), fmtSize(p.size), `${p.w}×${p.h}`].filter(Boolean).join(' · ')) + '<span id="lb-res"></span>';
    $('#lb-prev').disabled = i === 0;
    $('#lb-next').disabled = i === view.photos.length - 1;
    $('#lb-trash').hidden = !isOwner();
    // Show the cached thumbnail instantly, then a large version. If the large
    // version is slow or throttled, fetch the original file instead.
    lb.img.src = p.thumb(THUMB_H);
    lb.img.classList.add('loading');
    let shown = false;
    const full = new Image();
    full.onload = () => {
      if (token !== lb.token) return;
      if (!lb.original) { shown = true; setLbImage(full.src); }
      prefetch(view.photos[i + 1]); prefetch(view.photos[i - 1]); // get the neighbours ready
    };
    let triedAlt = false;
    full.onerror = () => {
      if (token !== lb.token || shown) return;
      if (!triedAlt && p.fullAlt) { triedAlt = true; full.src = p.fullAlt; }
      else loadOriginal(p, token);
    };
    const ready = prefetched.get(p.id);
    if (ready?.complete && ready.naturalWidth) { shown = true; setLbImage(ready.src); }
    full.src = p.full;
    // Only if the large version is really stuck, fetch the original file instead.
    setTimeout(() => { if (token === lb.token && !shown) loadOriginal(p, token); }, 7000);
    if (TOUCH) {
      const dl = $('#lb-dl');
      setPreparing(dl, !blobReady.has(p.id));
      getBlob(p).then(() => {
        if (token !== lb.token) return;
        setPreparing(dl, false);
        getBlob(view.photos[i + 1] || p).catch(() => {}); // and the next one, for swiping
      }, () => { if (token === lb.token) setPreparing(dl, false); });
    }
  }
  function setZoom(on, ev) {
    const stage = $('#lb-stage');
    if (!on) { stage.classList.remove('zoomed'); stage.scrollTo(0, 0); return; }
    const r = lb.img.getBoundingClientRect();
    const fx = ev ? (ev.clientX - r.left) / r.width : 0.5, fy = ev ? (ev.clientY - r.top) / r.height : 0.5;
    stage.classList.add('zoomed');
    const center = () => {
      stage.scrollLeft = lb.img.offsetWidth * fx - stage.clientWidth / 2;
      stage.scrollTop = lb.img.offsetHeight * fy - stage.clientHeight / 2;
    };
    center();
    const p = view.photos[lb.i];
    if (!lb.original && p) loadOriginal(p, lb.token).then(() => { if (stage.classList.contains('zoomed')) requestAnimationFrame(center); });
  }
  // On a computer, start loading the large version when the pointer rests on a photo.
  if (!TOUCH) {
    let hoverTimer;
    app.addEventListener('mouseover', e => {
      const t = e.target.closest('.tile');
      clearTimeout(hoverTimer);
      if (t) hoverTimer = setTimeout(() => prefetch(view.photos[+t.dataset.i]), 120);
    });
  }
  lb.img.addEventListener('click', e => { e.stopPropagation(); setZoom(!$('#lb-stage').classList.contains('zoomed'), e); });
  function openLightbox(photoId) {
    const i = view.photos.findIndex(p => p.id === photoId);
    if (i < 0) return closeLightbox();
    setSelecting(false);
    showPhoto(i);
  }
  function closeLightbox() {
    if (lb.el.hidden) return;
    lb.el.hidden = true; lb.i = -1; lb.token++;
    lb.img.removeAttribute('src');
    setZoom(false);
    if (lb.objUrl) { URL.revokeObjectURL(lb.objUrl); lb.objUrl = null; }
    document.body.classList.remove('lb-open');
  }
  const go = d => {
    const p = view.photos[lb.i + d];
    if (p) location.replace(photoHash(view.albumId, p.id));
  };
  const exitLightbox = () => {
    if (history.state?.lb) history.back();
    else location.replace(albumHash(view.albumId));
  };
  $('#lb-prev').onclick = () => go(-1);
  $('#lb-next').onclick = () => go(1);
  $('#lb-close').onclick = exitLightbox;
  $('#lb-dl').onclick = () => downloadOne(view.photos[lb.i]);
  $('#lb-share').onclick = () => shareLink(view.photos[lb.i].name);
  $('#lb-trash').onclick = async () => {
    const p = view.photos[lb.i];
    if (!confirm(`Move "${p.name}" to the Google Drive trash? You can restore it from Drive for 30 days.`)) return;
    try { await src.trash(p.id); toast('Moved to Drive trash').done(); src.invalidate(view.albumId); location.replace(albumHash(view.albumId)); refresh(); }
    catch (e) { toast(e.message).error(); }
  };
  $('#lb-stage').addEventListener('click', e => { if (e.target.id === 'lb-stage') exitLightbox(); });
  let touchX = null, touchY = null;
  $('#lb-stage').addEventListener('touchstart', e => { if ($('#lb-stage').classList.contains('zoomed') || e.touches.length > 1) { touchX = null; return; } touchX = e.touches[0].clientX; touchY = e.touches[0].clientY; }, { passive: true });
  $('#lb-stage').addEventListener('touchend', e => {
    if (touchX == null) return;
    const dx = e.changedTouches[0].clientX - touchX, dy = e.changedTouches[0].clientY - touchY;
    touchX = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) exitLightbox();
  });
  document.addEventListener('keydown', e => {
    if (lb.el.hidden) { if (e.key === 'Escape' && app.classList.contains('selecting')) setSelecting(false); return; }
    if (e.key === 'Escape' && $('#lb-stage').classList.contains('zoomed')) setZoom(false);
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'Escape') exitLightbox();
    else if (e.key.toLowerCase() === 'd' && !e.metaKey && !e.ctrlKey) downloadOne(view.photos[lb.i]);
  });

  // ---------- owner actions ----------
  async function newAlbum() {
    const name = prompt('Album name');
    if (!name?.trim()) return;
    try { await src.createAlbum(name.trim()); src.invalidate(); toast(`Created “${name.trim()}”`).done(); refresh(); }
    catch (e) { toast(e.message).error(); }
  }
  const IMG_EXT = /\.(jpe?g|png|gif|webp|heic|heif|tiff?|bmp|avif|dng|cr2|cr3|nef|arw|raf|orf|rw2)$/i;
  async function uploadFiles(fileList) {
    const files = [...fileList].filter(f => f.type.startsWith('image/') || IMG_EXT.test(f.name));
    if (!files.length) return toast('Those files aren\u2019t images.').error();
    const albumId = view.albumId;
    const total = files.reduce((s, f) => s + f.size, 0) || 1;
    const prog = new Map();
    const t = toast(`Uploading ${plural(files.length, 'photo')}…`).set(`Uploading ${plural(files.length, 'photo')}…`, 0);
    let ok = 0, failed = 0;
    await pool(files, 3, async f => {
      try {
        await src.upload(f, albumId, fr => {
          prog.set(f, fr * f.size);
          t.set(`Uploading ${ok + 1 > files.length ? files.length : ok + 1} of ${files.length}…`, [...prog.values()].reduce((a, b) => a + b, 0) / total);
        });
        ok++;
      } catch (e) { failed++; console.error(e); }
    });
    if (failed) t.error(`${plural(ok, 'photo')} uploaded, ${failed} failed.`); else t.done(`Uploaded ${plural(ok, 'photo')}.`);
    src.invalidate(albumId);
    refresh();
  }
  $('#file-input').onchange = e => { if (e.target.files.length) uploadFiles(e.target.files); e.target.value = ''; };
  let dragDepth = 0;
  const canDrop = () => isOwner() && !!view.albumId;
  document.addEventListener('dragenter', e => { if (canDrop() && e.dataTransfer.types.includes('Files')) { dragDepth++; $('#drop').hidden = false; } });
  document.addEventListener('dragleave', () => { if (dragDepth && --dragDepth === 0) $('#drop').hidden = true; });
  document.addEventListener('dragover', e => { if (canDrop()) e.preventDefault(); });
  document.addEventListener('drop', e => {
    if (!canDrop()) return;
    e.preventDefault(); dragDepth = 0; $('#drop').hidden = true;
    if (e.dataTransfer.files.length) uploadFiles(e.dataTransfer.files);
  });

  // ---------- click delegation ----------
  document.addEventListener('click', e => {
    const act = e.target.closest('[data-act]');
    const tile = e.target.closest('.tile');
    if (act) {
      const a = act.dataset.act;
      if (a === 'check' && tile) { e.preventDefault(); e.stopPropagation(); return toggleSel(tile); }
      e.preventDefault();
      if (a === 'dl-all') downloadMany(view.photos, view.name);
      else if (a === 'select') setSelecting(!app.classList.contains('selecting'));
      else if (a === 'share-album') shareLink(view.name);
      else if (a === 'upload') $('#file-input').click();
      else if (a === 'new-album') newAlbum();
      else if (a === 'signin') signIn();
      else if (a === 'signout') signOut();
      return;
    }
    if (tile) {
      if (app.classList.contains('selecting')) { e.preventDefault(); return toggleSel(tile); }
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      history.pushState({ lb: true }, '', tile.getAttribute('href'));
      route();
    }
  });

  // ---------- router ----------
  let renderedAlbum = null;
  async function route() {
    let m = location.hash.match(/^#\/a\/([\w-]+)(?:\/([\w-]+))?/);
    const pm = location.hash.match(/^#\/p\/([\w-]+)/);
    try {
      if (pm && !rootIsHome) { await renderHome(); renderedAlbum = rootIsHome ? src.root : null; }
      if (pm) m = [null, src.root, pm[1]];
      if (!m && rootIsHome && renderedAlbum === src.root) { closeLightbox(); }
      else if (!m) {
        closeLightbox(); renderedAlbum = null; view = { albumId: null, photos: [], name: '' };
        setSelecting(false);
        await renderHome();
        if (rootIsHome) renderedAlbum = src.root;
      } else {
        const [, albumId, photoId] = m;
        if (renderedAlbum !== albumId) { closeLightbox(); renderedAlbum = albumId; await renderAlbum(albumId); }
        if (photoId) openLightbox(photoId); else closeLightbox();
      }
    } catch (e) { renderedAlbum = null; closeLightbox(); renderError(e); }
    renderFooter();
  }
  function refresh() { renderedAlbum = null; route(); }
  // ---------- share-link maker (?new) ----------
  const RECENT_KEY = 'photo-share-links';
  const recent = () => { try { return JSON.parse(localStorage.getItem(RECENT_KEY)) || []; } catch { return []; } };
  const shortUrl = name => `${location.origin}${BASE}${slugify(name)}`;
  let sharedP = null; // [{id, name, url}] for the main folder and the folders inside it
  const sharedFolders = () => sharedP ||= (async () => {
    if (!MAIN_FOLDER) return [];
    const [main, inside] = await Promise.all([src.info(MAIN_FOLDER), src.shares()]);
    return [main, ...inside].map(f => ({ id: f.id, name: f.name, url: shortUrl(f.name) }));
  })().catch(() => []);
  async function shareUrl(id) {
    const hit = (await sharedFolders()).find(f => f.id === id);
    return hit ? hit.url : `${location.origin}${BASE}?folder=${id}`;
  }
  async function renderMaker(freshId) {
    document.title = `Share a folder · ${C.siteTitle}`;
    loading();
    const shared = await sharedFolders();
    const links = recent().filter(l => l.id !== freshId && !shared.some(f => f.id === l.id));
    app.innerHTML = `
      <header class="page-head">
        <h1>Share a folder</h1>
        <p class="tagline">Paste a Google Drive folder link to get a page where people can view and download its photos.
          Each folder gets its own link, so you can share as many as you like. In Drive, set the folder to
          <b>Share \u2192 Anyone with the link \u2192 Viewer</b> first.
          ${C.hideIndex ? 'For a short link, put the folder (or a Drive shortcut to it) inside your main shared folder.' : shared.length ? `For a short link like <b>${esc(shortUrl(shared[0].name).replace(/^https?:\/\//, ''))}</b>, put the folder (or a Drive shortcut to it) inside <b>${esc(shared[0].name)}</b>.` : ''}</p>
      </header>
      <form class="maker" id="mk">
        <input id="mk-in" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://drive.google.com/drive/folders/\u2026" required>
        <button class="btn primary" id="mk-go">Create link</button>
      </form>
      <div id="mk-out"></div>
      ${!C.hideIndex && shared.some(f => f.id !== freshId) ? `<h2 class="section-title" style="margin-top:44px">Shared folders</h2>
        <div class="links">${shared.filter(f => f.id !== freshId).map(l => linkRow(l, false, true)).join('')}</div>` : ''}
      ${links.length ? `<h2 class="section-title" style="margin-top:44px">Other links you made</h2>
        <div class="links">${links.map(l => linkRow(l)).join('')}</div>` : ''}`;
    $('#mk').onsubmit = async e => {
      e.preventDefault();
      const id = cleanId($('#mk-in').value);
      const out = $('#mk-out');
      if (!/^[\w-]{10,}$/.test(id)) { out.innerHTML = '<p class="mk-err">That doesn\u2019t look like a Google Drive folder link.</p>'; return; }
      $('#mk-go').disabled = true;
      out.innerHTML = '<p class="meta">Checking the folder\u2026</p>';
      try {
        const f = await src.info(id);
        const n = (await src.photos(id)).length;
        const item = { id, name: f.name, url: await shareUrl(id) };
        if (item.url.includes('?folder=')) localStorage.setItem(RECENT_KEY, JSON.stringify([item, ...recent().filter(l => l.id !== id)].slice(0, 30)));
        await renderMaker(id);
        $('#mk-out').innerHTML = `<div class="link-new"><p class="meta">Link ready for <b>${esc(f.name)}</b>${n ? ` \u00b7 ${plural(n, 'photo')}` : ' \u00b7 albums inside'}</p>${linkRow(item, true)}</div>`;
      } catch (err) {
        out.innerHTML = `<p class="mk-err">${esc(err.message)}</p>`;
        $('#mk-go').disabled = false;
      }
    };
    renderFooter();
  }
  function linkRow(l, fresh, fixed) {
    return `<div class="link-row${fresh ? ' fresh' : ''}" data-url="${esc(l.url)}" data-id="${esc(l.id)}">
      <div class="link-name"><b>${esc(l.name)}</b><span>${esc(l.url)}</span></div>
      <div class="link-btns">
        <button class="btn${fresh ? ' primary' : ''}" data-mk="copy">Copy link</button>
        <a class="btn" href="${esc(l.url)}" target="_blank" rel="noopener">Open</a>
        ${fresh || fixed ? '' : `<button class="btn" data-mk="remove" title="Remove from this list">${ICON.close}</button>`}
      </div></div>`;
  }
  app.addEventListener('click', async e => {
    const b = e.target.closest('[data-mk]');
    if (!b) return;
    const row = b.closest('.link-row');
    if (b.dataset.mk === 'copy') {
      try { await navigator.clipboard.writeText(row.dataset.url); toast('Link copied').done(); }
      catch { prompt('Copy this link:', row.dataset.url); }
    } else if (b.dataset.mk === 'remove') {
      localStorage.setItem(RECENT_KEY, JSON.stringify(recent().filter(l => l.id !== row.dataset.id)));
      row.remove();
    }
  });

  // With a links page (adminUrl), only links in its list open: /shared-photos/<name>.
  async function resolveLink(slug) {
    const r = await fetch(`${C.adminUrl}/resolve?slug=${encodeURIComponent(slug)}`, { cache: 'no-store' });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('The photo service is unavailable right now. Try again in a minute.');
    return r.json();
  }
  function renderRemoved() {
    document.title = C.siteTitle = 'Link not available';
    app.innerHTML = '<div class="state"><h2>This link isn’t available</h2><p>It may have been removed. Ask the person who sent it for a new link.</p></div>';
  }

  async function start() {
    if (DEMO) $('#banner').innerHTML = '<div class="banner"><b>Demo mode</b>: showing sample photos. Add your Google Drive details to <code>config.js</code> (see README.md) to show your own.</div>';
    if (MAKER) return renderMaker();
    if (C.adminUrl && !DEMO) {
      if (!SLUG) {
        // Plain address or an unlisted ?folder= link: nothing to show without a listed link.
        if (LINK_FOLDER) return renderRemoved();
        document.title = C.siteTitle;
        app.innerHTML = `<div class="state"><h2>Photos are shared by link</h2><p>Use the link you were sent to see and download the photos.</p></div>`;
        return;
      }
      loading();
      try {
        const hit = await resolveLink(SLUG);
        if (!hit) return renderRemoved();
        src.setRoot(hit.id);
        C.siteTitle = hit.name;
      } catch (e) { renderError(e); $('.back')?.remove(); renderFooter(); return; }
    } else if (HIDDEN) {
      document.title = C.siteTitle;
      app.innerHTML = `<div class="state"><h2>Photos are shared by link</h2><p>Use the link you were sent to see and download the photos.</p></div>`;
      return;
    } else if (LINK_FOLDER) {
      // A shared-folder link: title the page after the folder.
      loading();
      try { C.siteTitle = (await src.info(LINK_FOLDER)).name; }
      catch (e) { renderError(e); $('.back')?.remove(); renderFooter(); return; }
    }
    window.addEventListener('hashchange', route);
    route();
  }
  start();
})();
