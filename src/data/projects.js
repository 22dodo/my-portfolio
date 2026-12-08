// Projects shown on the home page and at the top of each case study.
export const projects = [
  {
    slug: "grimrepair",
    title: "Grim Repair",
    kind: "Mobile app · UX research",
    blurb: "Door-to-door electronics repair with pickup, live tracking and delivery.",
    year: "2021",
    cover: "/assets/images/home/GrimRepair.png",
    accent: "#2fbf86",
    tint: "#e2f8ee",
  },
  {
    slug: "triviayay",
    title: "Triviayay",
    kind: "Physical computing · Game",
    blurb: "An arcade trivia machine played by tapping RFID cards.",
    year: "2021",
    cover: "/assets/images/home/Triviayay.png",
    accent: "#2f8fd8",
    tint: "#e1f0f8",
  },
  {
    slug: "luze",
    title: "Luze",
    kind: "iOS app · Swift",
    blurb: "A personal time planner with weekly charts of where the hours went.",
    year: "2021",
    cover: "/assets/images/home/Luze.png",
    accent: "#e2675b",
    tint: "#fcecea",
  },
];

export const comingSoon = { title: "Sea Alpha", cover: "/assets/images/home/seaalpha.png" };

export const projectBySlug = (slug) => projects.find((p) => p.slug === slug);
