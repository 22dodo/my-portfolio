"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import s from "./Header.module.css";

import { RESUME } from "@/data/site";
const NAV = [
  { href: "/#work", label: "Work", match: (p) => p === "/" || p.startsWith("/work") },
  { href: "/gallery", label: "Gallery", match: (p) => p.startsWith("/gallery") },
  { href: "/about", label: "About", match: (p) => p.startsWith("/about") },
];

export default function Header() {
  const path = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);
  useEffect(() => {
    let last = scrollY;
    const onScroll = () => {
      const y = scrollY;
      setSolid(y > 8);
      setHidden(y > 160 && y > last);
      last = y;
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`${s.bar} ${solid ? s.solid : ""} ${hidden && !open ? s.hidden : ""}`}>
      <div className={`wrap ${s.inner}`}>
        <Link href="/" className={s.brand} aria-label="Geraldo Gosal, home">
          <span className={s.dot} aria-hidden="true" />Geraldo Gosal
        </Link>
        <nav className={s.nav} aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.label} href={n.href} className={`${s.link} ${n.match(path) ? s.active : ""}`}>{n.label}</Link>
          ))}
          <a href={RESUME} target="_blank" rel="noopener noreferrer" className={s.cta}>Resume <span aria-hidden="true">↗</span></a>
        </nav>
        <button className={s.menuBtn} aria-expanded={open} aria-controls="menu" onClick={() => setOpen((o) => !o)}>
          {open ? "Close" : "Menu"}
        </button>
      </div>
      <div id="menu" className={`${s.sheet} ${open ? s.sheetOpen : ""}`} hidden={!open}>
        <nav className="wrap" aria-label="Mobile">
          {NAV.map((n, i) => (
            <Link key={n.label} href={n.href} className={s.big} style={{ transitionDelay: `${60 + i * 50}ms` }}>
              <span className="label">0{i + 1}</span>{n.label}
            </Link>
          ))}
          <a href={RESUME} target="_blank" rel="noopener noreferrer" className={s.big} style={{ transitionDelay: "210ms" }}>
            <span className="label">04</span>Resume ↗
          </a>
        </nav>
      </div>
    </header>
  );
}
