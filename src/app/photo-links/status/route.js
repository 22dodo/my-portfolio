// Public: is a shared-photos link turned off? GET ?id=<Drive folder ID> → {deleted}
// Used by /shared-photos before showing a folder. Reveals nothing else.
import { getDeleted } from "../../../lib/photoLinks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req) {
  const id = new URL(req.url).searchParams.get("id") || "";
  let deleted = false;
  try { deleted = (await getDeleted()).some((d) => d.id === id); } catch {}
  return Response.json({ deleted }, { headers: { "Cache-Control": "no-store" } });
}
