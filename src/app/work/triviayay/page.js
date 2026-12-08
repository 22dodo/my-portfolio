import { Block, Bullets, CaseHero, CaseStudy, Cover, Fig, Figs, Sub } from "../../components/Case";

export const metadata = { title: "Triviayay", description: "Triviayay: an arcade-style trivia game built with an Arduino and RFID cards." };
const I = "/assets/images/triviayay/";

export default function Triviayay() {
  return (
    <CaseStudy slug="triviayay">
      <CaseHero slug="triviayay"
        intro="An arcade-style trivia machine. Players answer by tapping RFID cards, powered by an Arduino Uno."
        role="Front- and back-end development, visual design, hardware research, prototyping"
        duration="Feb – May 2021 · 12 weeks"
        team="7 people · 4 researchers, 2 product designers, 1 programmer (me)"
        link={{ href: "https://youtu.be/gzr0g7v8kSM", text: "Product demo" }} />
      <Cover src={`${I}trivia_prototype.png`} alt="Triviayay prototype" />

      <Block n={1} title="Aims">
        <p>Built for a physical prototyping course, the game targets young people and adults. The idea was a new way of learning that&apos;s more engaging than reading a paper textbook.</p>
        <Bullets items={["Does the design make playing more enjoyable?", "Does the design encourage learning?"]} />
      </Block>

      <Block n={2} title="Materials" tint>
        <p>What went into the machine:</p>
        <ul className="chips">
          {["Laptop", "RFID reader", "4 RFID tags", "Arduino Uno", "Buttons", "LED", "Buzzer", "Pin headers"].map((m) => <li key={m}>{m}</li>)}
        </ul>
      </Block>

      <Block n={3} title="First build">
        <p>Early on we chose the Arduino IDE and Processing, because the two connect to each other easily.</p>
        <Fig src={`${I}systemdiagram.png`} alt="System diagram" frame caption="System diagram" />
        <Sub>Triviayay 1.0</Sub>
        <Fig src={`${I}triviayay1.png`} alt="Triviayay version 1" max={460} />
        <Sub>Enclosure</Sub>
        <Figs cols={3}>
          <Fig src={`${I}3dmodel.png`} alt="3D model of the enclosure" caption="3D model" />
          <Fig src={`${I}cardboard1.png`} alt="Cardboard prototype" caption="Cardboard v1" />
          <Fig src={`${I}cardboard2.png`} alt="Cardboard prototype" caption="Cardboard v2" />
        </Figs>
      </Block>

      <Block n={4} title="Design" tint>
        <p>We went with a colourful scheme to make it feel playful and fun.</p>
        <Sub>Home screen</Sub>
        <p>The start page introduces the game to the player.</p>
        <Fig src={`${I}triviaD1.png`} alt="Home screen" />
        <Sub>Gameplay</Sub>
        <p>When the game starts, questions load from an online trivia database. The player has 10 seconds to answer by tapping the RFID card for their answer. Each new question refreshes the connection and loads a new random set.</p>
        <Fig src={`${I}triviaD2.gif`} alt="Gameplay animation" />
        <Sub>Final enclosure</Sub>
        <p>Designed in Tinkercad, inspired by retro arcade machines.</p>
        <Figs cols={2}>
          <Fig src={`${I}triviaD3.png`} alt="Enclosure design" />
          <Fig src={`${I}triviaD4.png`} alt="Enclosure design" />
        </Figs>
      </Block>

      <Block n={5} title="Demo" wide>
        <p>How the prototype works, and what happens when someone plays it.</p>
        <div className="video">
          <iframe src="https://www.youtube-nocookie.com/embed/gzr0g7v8kSM" title="Triviayay product demo" loading="lazy"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
        </div>
      </Block>

      <Block n={6} title="Feedback" tint>
        <p>Six people tested the prototype. Key findings:</p>
        <Bullets items={[
          "A fixed set of questions with a 'game over' would be better than an endless stream.",
          "Players wanted a difficulty setting, as some found the questions quite hard.",
        ]} />
      </Block>
    </CaseStudy>
  );
}
