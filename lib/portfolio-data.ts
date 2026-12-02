import { cache } from "react";
import { startingWork, type Entry } from "./portfolio";
import { readFreshStore, readPublicStore, type PortfolioStore } from "./storage";
import { defaultContent, sectionSchemas, type CustomContent } from "./studio-content";

function sortEntries(items: Entry[]) {
  return [...items].sort((a, b) => {
    const pubDiff = (b.publishedAt || "").localeCompare(a.publishedAt || "");
    return pubDiff !== 0 ? pubDiff : (b.updatedAt || "").localeCompare(a.updatedAt || "");
  });
}

function mergeEntries(stored: Entry[]): Entry[] {
  const storedIds = new Set(stored.map(entry => entry.id));
  return sortEntries([...stored, ...startingWork.filter(entry => !storedIds.has(entry.id))]);
}

function extractCustomContent(store: PortfolioStore): CustomContent {
  function read<K extends keyof CustomContent>(key: K): CustomContent[K] {
    const parsed = sectionSchemas[key].safeParse(store.content[key]);
    return parsed.success ? parsed.data as CustomContent[K] : defaultContent[key];
  }
  return { studio: read("studio"), services: read("services"), collaborations: read("collaborations") };
}

export async function listEntries(includeDrafts = false): Promise<Entry[]> {
  const { store } = await readFreshStore();
  return mergeEntries(store.entries)
    .filter(entry => entry.status === "published" || (includeDrafts && entry.status === "draft"));
}

export async function listPublicEntries(scope: "projects" | "blog") {
  const isInScope = (entry: { kind: Entry["kind"] }) => (entry.kind === "blog") === (scope === "blog");
  const store = await readPublicStore();
  return mergeEntries(store.entries)
    .filter(entry => entry.status === "published" && isInScope(entry))
    .map(({ id, kind, title, category, cover, summary, credits, publishedAt, status }) => ({
      id, kind, title, category, cover, summary, credits, publishedAt, status,
    }));
}

export const findEntry = cache(async (id: string): Promise<Entry | undefined> => {
  const store = await readPublicStore();
  return store.entries.find(entry => entry.id === id) ?? startingWork.find(entry => entry.id === id);
});

export async function findEntryFresh(id: string): Promise<Entry | undefined> {
  const { store } = await readFreshStore();
  return store.entries.find(entry => entry.id === id) ?? startingWork.find(entry => entry.id === id);
}

export const getCustomContent = cache(async (): Promise<CustomContent> => {
  const store = await readPublicStore();
  return extractCustomContent(store);
});

export async function getFreshCustomContent(): Promise<CustomContent> {
  const { store } = await readFreshStore();
  return extractCustomContent(store);
}
