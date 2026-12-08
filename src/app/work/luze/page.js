import { Block, Bullets, CaseHero, CaseStudy, Cover, Fig } from "../../components/Case";

export const metadata = { title: "Luze", description: "Luze: a personal time-management iOS app with weekly productivity charts." };
const I = "/assets/images/luze/";

export default function Luze() {
  return (
    <CaseStudy slug="luze">
      <CaseHero slug="luze"
        intro="A personal time planner for mapping out your day, with weekly charts that show where your hours actually went."
        role="Visual design, front-end development, interaction, pitching"
        duration="Apr – May 2021 · 4 weeks"
        team="4 people · iOS development class" />
      <Cover src={`${I}luzeMockup.png`} alt="Luze app mockup" />

      <Block n={1} title="The problem">
        <p>Time management is a problem almost everyone shares, so we set out to tackle it. The app focuses on three things:</p>
        <Bullets items={[
          <>Never missing a task<ul><li>Record important schedules</li><li>Check off whether a task is done</li></ul></>,
          <>Using time efficiently<ul><li>Add and update tasks</li><li>See the day&apos;s tasks in time order</li></ul></>,
          <>A balanced lifestyle<ul><li>An overview of the daily routine</li><li>Reflect on how the time was spent</li></ul></>,
        ]} />
      </Block>

      <Block n={2} title="Persona" tint>
        <p>We created a persona to narrow down the audience and keep the whole team designing for the same person.</p>
        <Fig src={`${I}persona.png`} alt="Luze user persona" />
      </Block>

      <Block n={3} title="Framework">
        <p>The app runs natively from Xcode and is built from three parts: Swift for the logic, UIKit and Storyboard for the interface, and GitHub for collaboration.</p>
        <Fig src={`${I}frameworkLuze.png`} alt="Luze technical framework" />
        <Fig src={`${I}githubcommits.png`} alt="GitHub commit history" frame caption="Commit history" />
        <Fig src={`${I}luzeDev.png`} alt="Luze in development" caption="In development" />
        <Fig src={`${I}luzeDev2.png`} alt="Luze in development" />
      </Block>

      <Block n={4} title="Final product" tint>
        <p>A preview from the final presentation of the app.</p>
        <Fig src={`${I}luzeMockup2.png`} alt="Final Luze screens" />
      </Block>

      <Block n={5} title="Challenges">
        <Bullets items={[
          <><b>Time.</b> With a strict four-week limit, we couldn&apos;t build several features we had planned, and the app shipped with a few non-essential menus missing. The lesson: time management matters most when you&apos;re building a product.</>,
          <><b>Git conflicts.</b> We kept the code on GitHub, but some of us (me included) were new to it, and branch conflicts held us up a lot.</>,
          <><b>Layout.</b> Late in development we struggled with aspect ratios and layout, because the screens didn&apos;t scale automatically across iPhone sizes.</>,
        ]} />
      </Block>
    </CaseStudy>
  );
}
