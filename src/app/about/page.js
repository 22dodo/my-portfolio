import Image from "next/image";
import PageHead from "../components/PageHead";
import Reveal from "../components/Reveal";
import { RESUME } from "@/data/site";
import s from "./about.module.css";

export const metadata = { title: "About", description: "Geraldo Gosal: interaction designer, developer and photographer in Sydney." };

const FACTS = [
  ["Studied", "Interaction Design, University of Technology Sydney"],
  ["Focus", "UI/UX design, front-end development, prototyping"],
  ["Off-screen", "Photography, music, hardware tinkering"],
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
          <p className={s.lead}>An Interaction Design grad from the University of Technology Sydney, all about making tech simple and user-friendly.</p>
          <p>Whether it&apos;s coursework or projects, my goal is creating designs that people find easy to use and, well, just plain like. I&apos;m most at home in the UI/UX space, where research, prototyping and building meet.</p>
          <p>Outside of the design hustle, you&apos;ll find me chilling with music and snapping photos. Music and photography let me unwind and bring a creative spin to life. It&apos;s my way of balancing the structured design world with something a bit more free-spirited.</p>
          <p>When I&apos;m not in the digital world, I&apos;m diving into the hardware side of things: tinkering with gadgets and figuring out how they tick. It&apos;s not just a hobby; it keeps me on top of tech trends and keeps things fresh.</p>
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
