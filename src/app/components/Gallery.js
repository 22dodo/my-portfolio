"use client";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import s from "./Gallery.module.css";

// Masonry columns + a full-screen viewer (arrow keys, swipe, Esc).
export default function Gallery({ photos }) {
  const [open, setOpen] = useState(-1);
  const n = photos.length;
  const go = useCallback((d) => setOpen((i) => (i + d + n) % n), [n]);

  useEffect(() => {
    if (open < 0) return;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(-1);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    addEventListener("keydown", onKey);
    return () => { removeEventListener("keydown", onKey); document.documentElement.style.overflow = ""; };
  }, [open, go]);

  let startX = null;
  const p = open >= 0 ? photos[open] : null;

  return (
    <>
      <div className={s.grid}>
        {photos.map((ph, i) => (
          <button key={ph.src} className={s.cell} onClick={() => setOpen(i)} aria-label={`Open photo ${i + 1}`}>
            <Image src={ph.src} alt={ph.alt || `Photo ${i + 1}`} width={ph.w} height={ph.h}
              sizes="(max-width: 600px) 50vw, (max-width: 1100px) 33vw, 25vw" />
            <span className={`mono ${s.no}`}>{String(i + 1).padStart(2, "0")}</span>
          </button>
        ))}
      </div>

      {p && (
        <div className={s.viewer} role="dialog" aria-modal="true" aria-label={`Photo ${open + 1} of ${n}`}
          onClick={(e) => e.target === e.currentTarget && setOpen(-1)}
          onTouchStart={(e) => (startX = e.touches[0].clientX)}
          onTouchEnd={(e) => { if (startX === null) return; const dx = e.changedTouches[0].clientX - startX; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); startX = null; }}>
          <div className={s.stage} onClick={(e) => e.target === e.currentTarget && setOpen(-1)}>
            <Image key={p.src} src={p.src} alt={p.alt || `Photo ${open + 1}`} width={p.w} height={p.h} sizes="100vw" quality={85} className={s.big} priority />
          </div>
          <div className={s.bar}>
            <span className="mono">{String(open + 1).padStart(2, "0")} / {n}</span>
            <div className={s.btns}>
              <button onClick={() => go(-1)} aria-label="Previous photo">←</button>
              <button onClick={() => go(1)} aria-label="Next photo">→</button>
              <button onClick={() => setOpen(-1)} aria-label="Close">Close</button>
            </div>
          </div>
          {/* Preload neighbours so arrowing through is instant */}
          <div hidden>
            {[1, -1].map((d) => { const q = photos[(open + d + n) % n]; return <Image key={d} src={q.src} alt="" width={q.w} height={q.h} sizes="100vw" quality={85} priority />; })}
          </div>
        </div>
      )}
    </>
  );
}
