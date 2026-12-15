"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { gallery } from "@/data/gallery";
import s from "./Home.module.css";

const PHOTOS = [
  gallery[9], // pagoda
  gallery[19], // cherry blossom
  gallery[7], // Mount Fuji
];

// Three prints on the table; they lean towards the pointer and fan out on hover.
export default function PhotoStack() {
  const ref = useRef(null);
  const move = (e) => {
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--mx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    ref.current.style.setProperty("--my", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  const leave = () => { ref.current.style.setProperty("--mx", 0); ref.current.style.setProperty("--my", 0); };
  return (
    <Link href="/gallery" ref={ref} className={s.stack} onPointerMove={move} onPointerLeave={leave} aria-label="Open the photo gallery">
      {PHOTOS.map((p, i) => (
        <figure key={p.src} className={s.print} style={{ "--i": i }}>
          <Image src={p.src} alt={p.alt} width={p.w} height={p.h} sizes="(max-width: 900px) 50vw, 22vw" priority={i === 2} />
          <figcaption className="mono">{String(14 + i * 9).padStart(2, "0")}A</figcaption>
        </figure>
      ))}
      <span className={s.stackTag}>Gallery →</span>
    </Link>
  );
}
