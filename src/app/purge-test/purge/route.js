// TEMPORARY test (never merged): clears only the "purge-test" tag.
import { purgeCache } from "@netlify/functions";
export const dynamic = "force-dynamic";
export async function GET() {
  try { await purgeCache({ tags: ["purge-test"] }); return Response.json({ purged: true }); }
  catch (e) { return Response.json({ purged: false, error: String(e) }, { status: 500 }); }
}
