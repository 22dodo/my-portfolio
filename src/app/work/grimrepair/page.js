import { Block, Bullets, CaseHero, CaseStudy, Cover, Fig, Figs, Sub } from "../../components/Case";

export const metadata = { title: "Grim Repair", description: "Grim Repair: an end-to-end electronics repair app with pickup, tracking and delivery." };
const I = "/assets/images/grimrepair/";
const MIRO = "https://miro.com/app/board/o9J_lu0eDfE=/?invite_link_id=221725230630";

export default function GrimRepair() {
  return (
    <CaseStudy slug="grimrepair">
      <CaseHero slug="grimrepair"
        intro="Repairing a phone shouldn't mean a trip across town. Grim Repair handles the whole job: pickup, repair, live tracking and delivery."
        role="User research, wireframing, prototyping & usability testing, pitching"
        duration="Aug – Nov 2021 · 12 weeks"
        team="5 designers · UTS capstone"
        link={{ href: "https://bit.ly/3NTfGlX", text: "Prototype demo" }} />
      <Cover src={`${I}GrimRepairMockup.png`} alt="Grim Repair app mockup" />

      <Block n={1} title="Background">
        <p>After the pandemic, my team proposed an idea to improve the experience of repairing electronic devices, with a focus on minimising physical contact between customers and repair vendors.</p>
        <p>The team had five designers. I was responsible for the UI/UX design, the research and the final presentation. The project ran for three months, from the first idea to a high-fidelity prototype.</p>
        <Bullets items={["Won a design award.", "Identified most of the key problems.", "Delivered on time."]} />
      </Block>

      <Block n={2} title="The problem" tint>
        <p>We started with a brainstorm and interviews, which revealed several pain points for our target audience:</p>
        <Bullets items={[
          "Unfair pricing from repair vendors.",
          "Overspending because of a limited understanding of technology.",
          "Repair shops that are hard to reach for some groups of people.",
          "Slow turnaround on repairs.",
        ]} />
      </Block>

      <Block n={3} title="Design process">
        <p>We followed the Lean UX method, which cycles through three phases: Think, Make and Check.</p>
        <Fig src={`${I}leanUXFramework.png`} alt="Lean UX cycle: think, make, check" frame max={420} caption="Lean UX: think → make → check" />
      </Block>

      <Block n={4} title="Key features (MVP)" tint>
        <p>Before building anything, we wrote down our assumptions. We believed the app could offer same-day repairs, with registered drivers collecting and returning devices wherever the customer wanted.</p>
        <Bullets items={["Driver pickup and delivery.", "Comparing vendors on price and turnaround.", "Real-time tracking."]} />
        <p>We then made a few early mock-ups:</p>
        <Fig src={`${I}lofiandmidfi.png`} alt="Low and mid fidelity mock-ups" frame caption="Low- and mid-fidelity mock-ups" />
        <p>We ran interviews and usability tests with 10 people, then built an affinity diagram of what worked and what needed improving. We coded the interviews under &apos;driver&apos; and &apos;customer&apos;, grouped the codes bottom-up into categories and sub-categories around the app&apos;s features, and refined them into clear themes in the final iteration.</p>
        <Figs cols={2}>
          <Fig src={`${I}driver.png`} alt="Affinity diagram for drivers" href={MIRO} caption="Affinity map · drivers" />
          <Fig src={`${I}customer.png`} alt="Affinity diagram for customers" href={MIRO} caption="Affinity map · customers" />
        </Figs>
        <Fig src={`${I}heuristic_design.png`} alt="Heuristic evaluation table" frame href="https://docs.google.com/spreadsheets/d/1T6SRLQjHtiteKbZxtRjiq6fjwtIlfixQRjgw9WT42DA/edit?usp=sharing" caption="Heuristic evaluation" />
      </Block>

      <Block n={5} title="Design" wide>
        <p>After a few iterations we arrived at a minimal, high-fidelity prototype. Green was chosen to give it a calm, natural feel.</p>
        <Sub>Welcome & registration</Sub>
        <Figs cols={4}>
          <Fig src={`${I}login.png`} alt="Login screen" />
          <Fig src={`${I}signup.png`} alt="Sign-up screen" />
          <Fig src={`${I}home.png`} alt="Home screen" caption="Home · customer" />
          <Fig src={`${I}homedriver.png`} alt="Driver home screen" caption="Home · driver" />
        </Figs>
        <Sub>Devices, orders & live tracking</Sub>
        <Figs cols={4}>
          <Fig src={`${I}listOfDevices.png`} alt="List of devices screen" />
          <Fig src={`${I}orderhistory.png`} alt="Order list screen" />
          <Fig src={`${I}track.png`} alt="Live tracking screen" />
          <Fig src={`${I}messages.png`} alt="Messages screen" />
        </Figs>
        <Sub>Driver earnings</Sub>
        <Figs cols={4}>
          <Fig src={`${I}earnings.png`} alt="Earnings screen" />
          <Fig src={`${I}earningdetails.png`} alt="Earnings detail screen" />
        </Figs>
      </Block>

      <Block n={6} title="Development" tint>
        <p>Three tools took the prototype from sketch to hi-fi: Balsamiq for low-fidelity sketches, Adobe XD to give them a more vibrant, high-contrast look, and ProtoPie to add the micro-interactions.</p>
        <Fig src={`${I}framework.png`} alt="Tools used: Balsamiq, Adobe XD, ProtoPie" />
      </Block>

      <Block n={7} title="Takeaways">
        <p>This project let me use everything I had learned about UI/UX so far. We hit a few problems along the way: as a team we came up with 23 extra features, far more than the three our minimum viable product needed, and with time running short we kept the low- and mid-fidelity mock-ups minimal.</p>
        <p>The biggest lesson: functionality and the overall user experience matter most when designing an app.</p>
      </Block>
    </CaseStudy>
  );
}
