import { z } from "zod";
import { isBrandAsset, isUploadedCover } from "./brand-assets";

export const secureUrl = z.string().trim().max(1000).refine(value => {
  if (!value) return true;
  try { return new URL(value).protocol === "https:"; }
  catch { return false; }
}, "Use a complete HTTPS URL.");

const required = (limit: number) => z.string().trim().min(1).max(limit);
const person = z.object({
  name: required(80), role: required(80), url: secureUrl,
  bio: z.string().trim().max(1000).default(""),
  credentials: z.string().trim().max(800).default(""),
  workLink: secureUrl.default(""),
});

export const studioSchema = z.object({
  heroDescription: required(250),
  about: required(2000),
  email: z.string().trim().email("Enter a valid studio email.").max(150),
  instagram: secureUrl,
  team: z.array(person).max(8),
  showJournal: z.boolean(),
});

export const servicesSchema = z.array(z.object({
  title: required(80),
  description: required(320),
  items: z.array(required(100)).max(15),
  workLink: secureUrl.default(""),
  cover: z.string().refine(path => !path || isBrandAsset(path) || isUploadedCover(path), "Choose a valid cover image.").default(""),
})).max(12);

export const relationships = ["Client", "Creative collaboration", "Distribution platform", "Project reference", "Production partner"] as const;
export const collaborationsSchema = z.array(z.object({
  name: required(100),
  category: required(70),
  relationship: z.union([z.enum(relationships), z.literal("")]),
  url: secureUrl,
  published: z.boolean(),
}).refine(item => !item.published || !!item.relationship, "Choose the confirmed relationship before publishing a brand or platform.")).max(30);

export type StudioContent = z.infer<typeof studioSchema>;
export type Services = z.infer<typeof servicesSchema>;
export type Collaborations = z.infer<typeof collaborationsSchema>;
export type CustomContent = { studio: StudioContent; services: Services; collaborations: Collaborations };

export const sectionSchemas = { studio: studioSchema, services: servicesSchema, collaborations: collaborationsSchema };

export const defaultContent: CustomContent = {
  studio: {
    heroDescription: "A creative production company working across cinema, AI filmmaking, advertising, and digital content.",
    about: "Ratnagam Talkies is a creative production company based in Patna. We bring together cinema, storytelling, and AI to make short films, branded content, and original digital productions. Our work spans live action, animation, and hybrid production, with a focus on visual storytelling and ideas built for each format.",
    email: "theratnagamtalkies@gmail.com",
    instagram: "https://www.instagram.com/ratnagamtalkies/",
    team: [
      {
        name: "Agam Anand", role: "Founder", url: "https://www.instagram.com/ratnagamtalkies/p/De1ei_NE1uJ/?img_index=1",
        bio: "Agam Anand is the founder of Ratnagam Talkies, a creative production company bringing together film, AI filmmaking, and branded content.",
        credentials: "Founder, Ratnagam Talkies", workLink: "",
      },
      {
        name: "Jatin Baranwal", role: "Operations Head", url: "https://www.instagram.com/ratnagamtalkies/p/DfHWRBQk1cS/",
        bio: "Jatin Baranwal is the Operations Head at Ratnagam Talkies.",
        credentials: "Operations Head, Ratnagam Talkies", workLink: "",
      },
    ],
    showJournal: true,
  },
  services: [
    { title: "Film & Animation", description: "Story development and production for short films, documentaries, and animated projects.", items: ["Live-action film", "AI film", "Hybrid film", "Documentary & docudrama", "2D & 3D animation"] },
    { title: "Advertising", description: "Concept-led visual campaigns and branded content for digital audiences.", items: ["Live-action advertising", "AI advertising", "Branded content"] },
    { title: "Music Videos", description: "Visual treatments and production for music releases.", items: ["Live-action music video", "AI music video"] },
    { title: "Series & Vertical Content", description: "Hybrid series that blend AI and live action, plus vertical reels using live action, AI, and 2D or 3D animation.", items: ["Hybrid microdramas", "Hybrid web series", "Reels & short-form"] },
    { title: "Post & Full Production", description: "Production support from the first brief through delivery.", items: ["Video editing", "Sound design", "Custom end-to-end production"] },
    { title: "Writing & Mentorship", description: "Guided practice for writers developing stories for the page and the screen.", items: ["Novel-writing mentorship", "Screenplay writing workshop", "Creative writing workshop"] },
  ].map(service => ({ ...service, cover: "", workLink: "" })),
  collaborations: [
    ["B&M Electrical Services", "Brand / business"],
    ["Lumara VISO Face Mask", "Product / brand"],
    ["Liberty Tax", "Brand / business"],
    ["Guru App by KUKU FM", "App / platform"],
    ["Story TV", "Platform"],
    ["DigiKhet", "Product / brand"],
    ["Vanix E-Charger", "Product"],
  ].map(([name, category]) => ({ name, category, url: "", relationship: "", published: false })),
};

export const serviceFormats: Record<string, string> = {
  "Hybrid microdramas": "Microdrama",
  "Hybrid web series": "Web series",
  "Video editing": "Post-production",
  "Sound design": "Post-production",
  "Custom end-to-end production": "Production portfolio",
  "Novel-writing mentorship": "Writing & workshops",
  "Screenplay writing workshop": "Writing & workshops",
  "Creative writing workshop": "Writing & workshops",
};
