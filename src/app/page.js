import Image from "next/image";
import Link from "next/link";
import Clock from "./components/Clock";
import FilmStrip from "./components/FilmStrip";
import PhotoStack from "./components/PhotoStack";
import ProjectIndex from "./components/ProjectIndex";
import Reveal from "./components/Reveal";
import RoleRoller from "./components/RoleRoller";
import s from "./components/Home.module.css";
import { gallery } from "@/data/gallery";

export default function HomePage() {
  return (
    <>
      <section className={`wrap ${s.hero}`}>
        <div className={s.heroTop}>
          <span className="label">Portfolio · Vol. 2</span>
          <span className="label"><Clock /></span>
        </div>
        <div className={s.heroGrid}>
          <h1 className={s.title}>
            <span className={s.line}><span>Hello, I&apos;m Geraldo,</span></span>
            <span className={s.line}><span>a <RoleRoller /></span></span>
            <span className={s.line}><span>based in Sydney.</span></span>
          </h1>
          <PhotoStack />
        </div>
        <div className={s.heroFoot}>
          <p className={s.intro}>
            I build things people find easy to use, and spend the rest of my time behind a camera or
            taking gadgets apart to see how they tick.
          </p>
          <div className={s.ctas}>
            <a href="#work" className={s.pill}>See the work <span aria-hidden="true">↓</span></a>
            <Link href="/about" className={`${s.pill} ${s.ghost}`}>About me</Link>
          </div>
        </div>
      </section>

      <section id="work" className={`wrap ${s.section}`}>
        <Reveal className={s.head}>
          <h2 className={s.h2}>Selected work</h2>
          <span className="label">Case studies (03)</span>
        </Reveal>
        <ProjectIndex />
      </section>

      <section className={s.section}>
        <Reveal className={`wrap ${s.head}`}>
          <h2 className={s.h2}>From the camera roll</h2>
          <Link href="/gallery" className="label ulink">All {gallery.length} photos →</Link>
        </Reveal>
        <FilmStrip />
      </section>

      <section className={`wrap ${s.section} ${s.about}`}>
        <Reveal className={s.aboutImg}>
          <Image src="/assets/images/gallery/about.jpg" alt="Geraldo under a ceiling of lights" width={3438} height={4297} sizes="(max-width: 800px) 90vw, 36vw" />
        </Reveal>
        <Reveal delay={120}>
          <span className="label">About</span>
          <p className={s.aboutText}>
            Interaction Design grad from UTS. I build small apps, take a lot of photos,
            and take gadgets apart.
          </p>
          <Link href="/about" className={s.pill}>More about me →</Link>
        </Reveal>
      </section>
    </>
  );
}
