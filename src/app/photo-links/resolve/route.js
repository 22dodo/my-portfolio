// Public: which Drive folder does a share link open?
// GET ?slug=<name> → { id, name } for active links, 404 otherwise.
// The photo page uses this, so only links in the list work.
import { getLinks } from "../../../lib/photoLinks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req) {
  const url = new URL(req.url);
  const slug = url.searchParams.get("slug") || "";
  const headers = { "Cache-Control": "no-store" };
  let link;
  try { link = (await getLinks(url.origin)).find((l) => l.slug === slug); }
  catch { return Response.json({ error: "unavailable" }, { status: 503, headers }); }
  if (!link) return Response.json({ error: "not found" }, { status: 404, headers });
  return Response.json({ id: link.id, name: link.name }, { headers });
}
