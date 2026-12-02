import { cache } from "react";
import { and, desc, eq, inArray, or } from "drizzle-orm";
import { getDb } from "../db";
import { entries, siteContent } from "../db/schema";
import { defaultContent, sectionSchemas, type CustomContent } from "./studio-content";
import { startingWork, type Entry } from "./portfolio";

export async function listEntries(includeDrafts = false): Promise<Entry[]> {
  const records = await getDb().select().from(entries).where(or(
    visibleStatus(includeDrafts),
    inArray(entries.id, startingWork.map(entry => entry.id)),
  )).orderBy(desc(entries.publishedAt), desc(entries.updatedAt));
  const storedIds = new Set(records.map(entry => entry.id));
  return [...records, ...startingWork.filter(entry => !storedIds.has(entry.id))]
    .filter(entry => entry.status === "published" || (includeDrafts && entry.status === "draft"));
}

export async function listPublicEntries(scope: "projects" | "blog") {
  const isInScope = (entry: { kind: Entry["kind"] }) => (entry.kind === "blog") === (scope === "blog");
  const records = await getDb().select({
    id: entries.id, kind: entries.kind, title: entries.title, category: entries.category,
    cover: entries.cover, summary: entries.summary, credits: entries.credits,
    publishedAt: entries.publishedAt, status: entries.status,
  }).from(entries).where(or(
    and(visibleStatus(false), inArray(entries.kind, scope === "blog" ? ["blog"] : ["studio", "personal", "group"])),
    inArray(entries.id, startingWork.map(entry => entry.id)),
  )).orderBy(desc(entries.publishedAt), desc(entries.updatedAt));
  const storedIds = new Set(records.map(entry => entry.id));
  return [...records, ...startingWork.filter(entry => !storedIds.has(entry.id))]
    .filter(entry => entry.status === "published" && isInScope(entry));
}

function visibleStatus(includeDrafts: boolean) {
  return inArray(entries.status, includeDrafts ? ["published", "draft"] : ["published"]);
}

export const findEntry = cache(async (id: string): Promise<Entry | undefined> => {
  const [stored] = await getDb().select().from(entries).where(eq(entries.id, id)).limit(1);
  return stored ?? startingWork.find(entry => entry.id === id);
});

export function parseContentValue(value?: string): unknown {
  if (!value) return undefined;
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

export const getCustomContent = cache(async (): Promise<CustomContent> => {
  const rows = await getDb().select().from(siteContent);
  const sections = new Map(rows.map(row => [row.section, parseContentValue(row.value)]));
  function read<K extends keyof CustomContent>(key: K): CustomContent[K] {
    const parsed = sectionSchemas[key].safeParse(sections.get(key));
    return parsed.success ? parsed.data as CustomContent[K] : defaultContent[key];
  }
  return { studio: read("studio"), services: read("services"), collaborations: read("collaborations") };
});
