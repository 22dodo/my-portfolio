// Deleted photo links, kept in Netlify Blobs (a small key-value store that
// comes with every Netlify site). Locally, where Netlify Blobs isn't
// available, it falls back to a JSON file in the system temp folder.
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";

const KEY = "deleted-links";
const LOCAL_FILE = path.join(os.tmpdir(), "shared-photos-deleted-links.json");

async function netlifyStore() {
  try {
    const { getStore } = await import("@netlify/blobs");
    return getStore({ name: "shared-photos", consistency: "strong" });
  } catch {
    return null;
  }
}

// [{ id, name, slug, deletedAt }]
export async function getDeleted() {
  const store = await netlifyStore();
  if (store) {
    try { return (await store.get(KEY, { type: "json" })) || []; }
    catch (e) { if (!/MissingBlobsEnvironment|environment has not been configured/i.test(`${e.name} ${e.message}`)) throw e; }
  }
  try { return JSON.parse(await fs.readFile(LOCAL_FILE, "utf8")); } catch { return []; }
}

export async function setDeleted(list) {
  const store = await netlifyStore();
  if (store) {
    try { await store.setJSON(KEY, list); return; }
    catch (e) { if (!/MissingBlobsEnvironment|environment has not been configured/i.test(`${e.name} ${e.message}`)) throw e; }
  }
  await fs.writeFile(LOCAL_FILE, JSON.stringify(list));
}
