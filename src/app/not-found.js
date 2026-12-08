import Link from "next/link";
export const metadata = { title: "Not found" };
export default function NotFound() {
  return (
    <section className="wrap" style={{ padding: "12vh var(--pad) 4vh", textAlign: "center" }}>
      <p className="label">Error 404 · Frame missing</p>
      <h1 style={{ fontWeight: 500, fontSize: "clamp(64px, 13vw, 200px)", lineHeight: 0.9, letterSpacing: "-0.03em", margin: "16px 0 24px" }}>
        Over<em style={{ color: "var(--accent)" }}>exposed.</em>
      </h1>
      <p style={{ color: "var(--ink-2)", marginBottom: 32 }}>This page didn&apos;t develop. It may have moved, or never existed.</p>
      <Link href="/" style={{ display: "inline-flex", padding: "13px 22px", borderRadius: 99, background: "var(--ink)", color: "var(--paper)" }}>Back home</Link>
    </section>
  );
}
