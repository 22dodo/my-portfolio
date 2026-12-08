import Image from "next/image";
import PageHead from "../components/PageHead";
import Reveal from "../components/Reveal";
import { RESUME } from "@/data/site";
import s from "./about.module.css";

export const metadata = { title: "About", description: "Geraldo Gosal: developer and photographer in Sydney." };

const FACTS = [
  ["Studied", "Bachelor of IT, University of Technology Sydney (2018–2021)"],
  ["Worked", "Software developer at DataQuest · Optical dispenser at Owndays · Sales at UNIQLO"],
  ["Builds with", "Java and Android, JavaScript and Next.js"],
  ["Off-screen", "Photography, taking gadgets apart, two ragdoll cats"],
  ["Based in", "Sydney, Australia"],
];
const PICS = [
  ["image26.jpg", 2773, 4160], ["profile2.jpg", 2773, 4160], ["profile3.jpg", 2773, 4160], ["profile4.jpg", 2688, 4032],
];

export default function About() {
  return (
    <>
      <PageHead label="About" title={<>Hey, I&apos;m <em>Geraldo.</em></>} />
      <section className={`wrap ${s.grid}`}>
        <Reveal className={s.portrait}>
          <Image src="/assets/images/gallery/about.jpg" alt="Geraldo under a ceiling of lights" width={3438} height={4297} sizes="(max-width: 900px) 90vw, 40vw" priority />
        </Reveal>
        <div className={s.copy}>
          <p className={s.lead}>I&apos;m a developer in Sydney. These days I work outside of tech, and I keep building things on the side.</p>
          <p>I moved to Sydney in 2018 to finish high school, then studied IT at UTS. After graduating I worked as a software developer at DataQuest, helping build an Android payment terminal for petrol stations and fixing their point-of-sale systems when something went wrong on site.</p>
          <p>Since then I&apos;ve worked in retail at UNIQLO and spent two years as an optical dispenser at Owndays, where I became the one people handed the tricky lens cuts and repairs to. It isn&apos;t software, but it taught me to be careful with details and to explain things to people who just want them to work.</p>
          <p>Outside of work I keep making small things for myself: a Sydney transport app for Mac, Windows and iPhone, a manga reader for my phone, a setup that controls the lamp and projector in my room, and the photo-sharing pages on this site.</p>
          <p>I also take a lot of photos, mostly on the street and when I travel. You can see some of them in the <a href="/gallery" className="ulink">gallery</a>.</p>
          <dl className={s.facts}>
            {FACTS.map(([k, v]) => (<div key={k}><dt className="label">{k}</dt><dd>{v}</dd></div>))}
          </dl>
          <a href={RESUME} target="_blank" rel="noopener noreferrer" className={s.pill}>View resume ↗</a>
        </div>
      </section>
      <section className={`wrap ${s.pics}`}>
        {PICS.map(([f, w, h], i) => (
          <Reveal key={f} delay={i * 80} className={s.pic}>
            <Image src={`/assets/images/gallery/${f}`} alt={`Photograph ${i + 1}`} width={w} height={h} sizes="(max-width: 700px) 50vw, 25vw" />
          </Reveal>
        ))}
      </section>
    </>
  );
}
