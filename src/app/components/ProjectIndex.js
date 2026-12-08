"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { comingSoon, projects } from "@/data/projects";
import s from "./Home.module.css";

// Big editorial rows. On a computer the cover floats next to the pointer;
// on touch screens each row shows its cover inline.
export default function ProjectIndex() {
  const [hover, setHover] = useState(null);
  const float = useRef(null);
  const move = (e) => {
    if (!float.current) return;
    float.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`;
  };
  return (
    <div className={s.index} onPointerMove={move} onPointerLeave={() => setHover(null)}>
      {projects.map((p, i) => (
        <Link key={p.slug} href={`/work/${p.slug}`} className={s.row} style={{ "--accent-p": p.accent, "--tint": p.tint }}
          onPointerEnter={() => setHover(i)}>
          <span className={`mono ${s.num}`}>{String(i + 1).padStart(2, "0")}</span>
          <span className={s.rowTitle}>{p.title}</span>
          <span className={s.rowMeta}><span>{p.kind}</span><span className="mono">{p.year}</span></span>
          <span className={s.rowArrow} aria-hidden="true">↗</span>
          <span className={s.rowCover}><Image src={p.cover} alt="" width={1440} height={810} sizes="100vw" /></span>
        </Link>
      ))}
      <div className={`${s.row} ${s.soon}`} onPointerEnter={() => setHover(projects.length)}>
        <span className={`mono ${s.num}`}>{String(projects.length + 1).padStart(2, "0")}</span>
        <span className={s.rowTitle}>{comingSoon.title}</span>
        <span className={s.rowMeta}><span>Fintech app</span><span className="mono">In progress</span></span>
        <span className={s.rowCover}><Image src={comingSoon.cover} alt="" width={1440} height={810} sizes="100vw" /></span>
      </div>
      <div ref={float} className={`${s.float} ${hover !== null ? s.floatOn : ""}`} aria-hidden="true">
        {[...projects, comingSoon].map((p, i) => (
          <Image key={p.cover} src={p.cover} alt="" width={1440} height={810} sizes="420px" className={hover === i ? s.floatImg : ""} />
        ))}
      </div>
    </div>
  );
}
