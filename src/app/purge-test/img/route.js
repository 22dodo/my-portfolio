// TEMPORARY test (never merged): an image tagged "purge-test" with public cache headers.
export const dynamic = "force-dynamic";
export async function GET() {
  const r = await fetch("https://lh3.googleusercontent.com/d/1G3BBA3txHN98HHRTjql-imhHYnOhY6iS=h300");
  return new Response(r.body, { headers: {
    "Content-Type": "image/jpeg",
    "Cache-Control": "public, max-age=2592000",
    "Netlify-CDN-Cache-Control": "public, max-age=2592000, durable",
    "Netlify-Cache-Tag": "purge-test",
    "X-Made-At": new Date().toISOString(),
  } });
}
