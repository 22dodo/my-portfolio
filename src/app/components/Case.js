// Building blocks for the case-study pages in app/work/*.
import Image from "next/image";
import Link from "next/link";
import Reveal from "./Reveal";
import { projectBySlug, projects } from "@/data/projects";
import { sizes } from "@/data/media";
import s from "./Case.module.css";

export function CaseStudy({ slug, children }) {
  const p = projectBySlug(slug);
  return <article style={{ "--accent-p": p.accent, "--tint": p.tint }}>{children}<NextProject slug={slug} /></article>;
}

export function CaseHero({ slug, role, duration, team, link, intro }) {
  const p = projectBySlug(slug);
  return (
    <header className={s.hero}>
      <div className="wrap">
        <Link href="/#work" className="label ulink">← All work</Link>
        <div className={s.heroTop}>
          <h1 className={s.title}>{p.title}</h1>
          <p className={s.kind}>{p.kind}<br /><span className="mono">{p.year}</span></p>
        </div>
        <div className={s.heroGrid}>
          <p className={s.intro}>{intro}</p>
          <dl className={s.meta}>
            <div><dt className="label">Role</dt><dd>{role}</dd></div>
            <div><dt className="label">Timeline</dt><dd>{duration}</dd></div>
            {team && <div><dt className="label">Team</dt><dd>{team}</dd></div>}
            {link && <div><dt className="label">See it</dt><dd><a href={link.href} target="_blank" rel="noopener noreferrer" className={s.btn}>{link.text} ↗</a></dd></div>}
          </dl>
        </div>
      </div>
    </header>
  );
}

// One chapter: number + heading on the left (sticky), content on the right.
export function Block({ n, title, tint, wide, children }) {
  return (
    <section className={`${s.block} ${tint ? s.tinted : ""}`}>
      <div className={`wrap ${s.blockGrid}`}>
        <Reveal className={s.blockHead}>
          <span className="mono">{String(n).padStart(2, "0")}</span>
          <h2>{title}</h2>
        </Reveal>
        <div className={`${s.body} ${wide ? s.wide : ""}`}>{children}</div>
      </div>
    </section>
  );
}

export function Fig({ src, alt, caption, href, frame, max }) {
  const [w, h] = sizes[src] || [1600, 1000];
  const img = <Image src={src} alt={alt} width={w} height={h} sizes="(max-width: 900px) 100vw, 70vw" unoptimized={src.endsWith(".gif")} />;
  return (
    <Reveal as="figure" className={`${s.fig} ${frame ? s.frame : ""}`} style={max ? { maxWidth: max } : undefined}>
      {href ? <a href={href} target="_blank" rel="noopener noreferrer" className={s.figLink}>{img}<span className={s.open}>Open ↗</span></a> : img}
      {caption && <figcaption className="mono">{caption}</figcaption>}
    </Reveal>
  );
}

export function Figs({ cols = 2, children }) {
  return <div className={s.figs} style={{ "--cols": cols, "--cols-m": Math.min(cols, 2) }}>{children}</div>;
}

export function Cover({ src, alt }) {
  return <div className="wrap"><Fig src={src} alt={alt} /></div>;
}

export function Bullets({ items }) {
  return (
    <ul className={s.bullets}>
      {items.map((it, i) => <li key={i}><span className="mono">{String(i + 1).padStart(2, "0")}</span><div>{it}</div></li>)}
    </ul>
  );
}

export function Sub({ children }) { return <h3 className={s.sub}>{children}</h3>; }

function NextProject({ slug }) {
  const i = projects.findIndex((x) => x.slug === slug);
  const next = projects[(i + 1) % projects.length];
  return (
    <Link href={`/work/${next.slug}`} className={`wrap ${s.next}`} style={{ "--accent-n": next.accent }}>
      <span className="label">Next project</span>
      <span className={s.nextTitle}>{next.title} <span aria-hidden="true">→</span></span>
    </Link>
  );
}
