import Image from "next/image";
import PageHead from "../components/PageHead";
import Reveal from "../components/Reveal";
import { RESUME } from "@/data/site";
import s from "./about.module.css";

export const metadata = { title: "About", description: "Geraldo Gosal: developer and photographer in Sydney." };

const FACTS = [
  ["Studied", "Interaction Design, University of Technology Sydney"],
  ["Worked", "Software developer at DataQuest · Optical dispenser at Owndays · Sales at UNIQLO"],
  ["Builds with", "Java and Android, JavaScript and Next.js"],
  ["Off-screen", "Cycling, music, photography, building PCs"],
  ["Based in", "Sydney, Australia"],
];
const PICS = [
  ["profile1.jpg", 2773, 4160], ["profile2.jpg", 2773, 4160], ["profile3.jpg", 2773, 4160], ["profile4.jpg", 2688, 4032],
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
          <p>I&apos;m someone who&apos;s always been curious about how things work, whether it&apos;s a piece of technology, a new gadget, or an idea that can be turned into something useful.</p>
          <p>With a background in Interaction Design from the University of Technology Sydney, I&apos;m interested in the intersection of technology, design, and everyday experiences. I enjoy exploring ideas, experimenting with different tools, and bringing concepts to life through prototyping and hands-on projects. For me, good design isn&apos;t necessarily about making things look complicated or impressive. It&apos;s about making things work well and feel intuitive to use.</p>
          <p>Outside of design and technology, I enjoy cycling, listening to music, and photography. I also have a soft spot for the hardware side of things, whether that&apos;s building PCs, tinkering with electronics, or simply figuring out how something works.</p>
          <p>I&apos;m always curious, always learning, and usually working on something new. I enjoy exploring different interests and seeing where they take me.</p>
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
