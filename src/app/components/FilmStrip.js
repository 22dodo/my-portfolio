import Image from "next/image";
import Link from "next/link";
import { gallery } from "@/data/gallery";
import s from "./Home.module.css";

const PICKS = [5, 13, 21, 40, 2, 30, 9, 44, 17, 36, 24, 47];

// An endlessly scrolling strip of negatives from the gallery.
export default function FilmStrip() {
  const frames = PICKS.map((n) => ({ ...gallery[n - 1], n }));
  const strip = (hidden) => (
    <div className={s.strip} aria-hidden={hidden || undefined}>
      {frames.map((f) => (
        <figure key={f.n} className={s.frame}>
          <Image src={f.src} alt={hidden ? "" : `Photo ${f.n}`} width={f.w} height={f.h} sizes="300px" />
          <figcaption className="mono">{String(f.n).padStart(2, "0")} ▸</figcaption>
        </figure>
      ))}
    </div>
  );
  return (
    <Link href="/gallery" className={s.film} aria-label="Open the photo gallery">
      <div className={s.filmTrack}>{strip(false)}{strip(true)}</div>
    </Link>
  );
}
