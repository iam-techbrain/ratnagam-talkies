export const projectKinds = ["studio", "personal", "group"] as const;
export const entryKinds = [...projectKinds, "blog"] as const;

export type EntryKind = (typeof entryKinds)[number];
export type EntryStatus = "draft" | "published" | "removed";

export type Entry = {
  id: string;
  title: string;
  kind: EntryKind;
  category: string;
  summary: string;
  body: string;
  link: string;
  cover: string;
  year: string;
  credits: string;
  status: EntryStatus;
  updatedAt: string;
  publishedAt: string;
};

export type Settings = {
  partnerName: string;
  partnerUrl: string;
};

export const kinds: Record<EntryKind, string> = {
  studio: "Studio work",
  personal: "Personal project",
  group: "Group project",
  blog: "Blog post",
};

export const formats = [
  "Live-action film", "AI film", "Hybrid film", "Documentary & docudrama",
  "2D & 3D animation", "Live-action advertising", "AI advertising",
  "Live-action music video", "AI music video", "Microdrama", "Web series",
  "Reels & short-form", "Post-production", "Writing & workshops",
  "Production portfolio", "Branded content",
] as const;

const common = { kind: "studio", status: "published", year: "", credits: "", updatedAt: "", publishedAt: "" } as const;
export const startingWork: Entry[] = [
  {
    ...common, id: "selected-productions", title: "Selected Productions", category: "Production portfolio",
    summary: "Explore the Ratnagam Talkies production portfolio.",
    body: "Browse the studio’s collection of work in the portfolio folder.",
    cover: "/media/production.webp",
    link: "https://drive.google.com/drive/folders/1c0AgJgZNzBxtfk0mLlA7Zd3onWraXxyq?usp=sharing",
  },
  {
    ...common, id: "docudrama", title: "DocuDrama", category: "Documentary & docudrama",
    summary: "A docudrama collection from Guru App.",
    body: "Explore the DocuDrama collection from Guru App.",
    cover: "/media/docudrama.webp", credits: "Guru App",
    link: "https://drive.google.com/drive/folders/1d0ugwv5eDn9Th0SDcU92rlrN1CTJGCbE?usp=sharing",
  },
  {
    ...common, id: "portfolio-film", title: "Portfolio Film", category: "Production portfolio",
    summary: "Watch an individual video from the studio portfolio.",
    body: "",
    cover: "/media/hero.webp",
    link: "https://drive.google.com/file/d/1P-CHpZqXn6S2bBci90MhtSezzxni-uX6/view?usp=sharing",
  },
];
