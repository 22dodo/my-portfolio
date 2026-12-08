// TEMPORARY test (never merged). ?all=1 clears the whole site cache, otherwise only the "purge-test" tag.
import { purgeCache } from "@netlify/functions";
export const dynamic = "force-dynamic";
export async function GET(req) {
  const all = new URL(req.url).searchParams.get("all") === "1";
  try { await purgeCache(all ? {} : { tags: ["purge-test"] }); return Response.json({ purged: true, all }); }
  catch (e) { return Response.json({ purged: false, error: String(e) }, { status: 500 }); }
}
