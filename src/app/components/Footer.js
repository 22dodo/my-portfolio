import Link from "next/link";
import Clock from "./Clock";
import { RESUME, EMAIL } from "@/data/site";
import s from "./Footer.module.css";

const SOCIALS = [
  { label: "Instagram", href: "https://www.instagram.com/22dodo__/" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/geraldogosal/" },
  { label: "GitHub", href: "https://github.com/22dodo" },
  { label: "Resume", href: RESUME },
];

export default function Footer() {
  return (
    <footer className={s.foot}>
      <div className="wrap">
        <p className="label">Say hello</p>
        <a href={`mailto:${EMAIL}`} className={s.big}>
          Let&apos;s make<br />something <em>good.</em>
          <span className={s.arrow} aria-hidden="true">→</span>
        </a>
        <div className={s.row}>
          <a href={`mailto:${EMAIL}`} className={`${s.email} ulink`}>{EMAIL}</a>
          <ul className={s.socials}>
            {SOCIALS.map((x) => (
              <li key={x.label}><a href={x.href} target="_blank" rel="noopener noreferrer" className="ulink">{x.label} ↗</a></li>
            ))}
          </ul>
        </div>
        <div className={s.base}>
          <span className="mono">© {new Date().getFullYear()} Geraldo Gosal</span>
          <span className="mono"><Clock /></span>
          <Link href="#main" className="mono ulink">Back to top ↑</Link>
        </div>
      </div>
    </footer>
  );
}
