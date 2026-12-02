import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { getDb, isDuplicateKey } from "../../../db";
import { entries, siteContent, studioSettings } from "../../../db/schema";
import { entryKinds, type Entry } from "../../../lib/portfolio";
import { findEntry, parseContentValue } from "../../../lib/portfolio-data";
import { isBrandAsset, isUploadedCover } from "../../../lib/brand-assets";
import { CoverError, deleteCover, maxCoverBytes, saveCover } from "../../../lib/cover-media";
import { defaultContent, sectionSchemas, secureUrl, servicesSchema } from "../../../lib/studio-content";
import { adminRequestOrigin, getPortfolioAdmin } from "../../../lib/portfolio-admin";

export const dynamic = "force-dynamic";

const entryForm = z.object({
  id: z.string().max(100),
  version: z.string().max(32),
  title: z.string().trim().min(1, "Enter a title.").max(120),
  kind: z.enum(entryKinds),
  category: z.string().trim().max(80),
  summary: z.string().trim().min(1, "Enter a short summary.").max(320),
  body: z.string().trim().max(24000),
  link: secureUrl,
  year: z.string().regex(/^(?:\d{4})?$/, "Enter a four-digit year."),
  credits: z.string().trim().max(180),
  status: z.enum(["draft", "published"]),
  clearCover: z.boolean(),
  brandAsset: z.string().refine(path => !path || isBrandAsset(path), "Choose an available brand image.").default(""),
}).refine(data => data.kind !== "blog" || data.status !== "published" || !!data.body, "Write your post before publishing.");

function failure(error: string, status: number) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

function nextVersion(previous?: string) {
  const previousTimestamp = Date.parse(previous ?? "");
  return new Date(Math.max(Date.now(), (Number.isFinite(previousTimestamp) ? previousTimestamp : 0) + 1)).toISOString();
}

async function writeEntry(entry: Entry, prior?: Entry) {
  const db = getDb();
  if (prior?.updatedAt) {
    const [result] = await db.update(entries).set(entry)
      .where(and(eq(entries.id, prior.id), eq(entries.updatedAt, prior.updatedAt)));
    return result.affectedRows > 0;
  }
  try {
    await db.insert(entries).values(entry);
    return true;
  } catch (error) {
    if (isDuplicateKey(error)) return false;
    throw error;
  }
}

async function saveEntry(form: FormData) {
  const raw = Object.fromEntries(form);
  const parsed = entryForm.safeParse({ ...raw, clearCover: raw.clearCover === "yes" });
  if (!parsed.success) return failure(parsed.error.issues[0].message, 400);

  const { clearCover, brandAsset, id: existingId, version, ...fields } = parsed.data;
  const prior = existingId ? await findEntry(existingId) : undefined;
  if (existingId && (!prior || prior.status === "removed")) return failure("This entry is unavailable.", 404);
  if (prior && version !== prior.updatedAt) return failure("This entry changed in another session. Refresh and try again.", 409);

  const uploaded = await saveCover(form.get("coverFile"));
  const cover = uploaded || brandAsset || (clearCover ? "" : (prior?.cover ?? ""));

  const now = nextVersion(prior?.updatedAt);
  const updated = {
    ...fields,
    id: existingId || crypto.randomUUID(),
    cover,
    updatedAt: now,
    publishedAt: fields.status === "published" ? (prior?.publishedAt || now) : (prior?.publishedAt || ""),
  };
  const saved = await writeEntry(updated, prior);
  if (!saved) {
    if (uploaded) await deleteCover(uploaded);
    return failure("This entry changed in another session. Refresh and try again.", 409);
  }
  if (prior?.cover && prior.cover !== cover) await deleteCover(prior.cover);
  return Response.json({ entry: updated }, { headers: { "Cache-Control": "no-store" } });
}

async function removeEntry(form: FormData) {
  const id = form.get("id");
  if (typeof id !== "string" || !id || id.length > 100) return failure("Invalid entry.", 400);
  const entry = await findEntry(id);
  if (!entry || entry.status === "removed") return failure("This entry is unavailable.", 404);
  if (form.get("version") !== entry.updatedAt) return failure("This entry changed in another session. Refresh and try again.", 409);

  // Preserve a tombstone for bundled work so that removed projects stay removed.
  const removal = { ...entry, status: "removed", cover: "", updatedAt: nextVersion(entry.updatedAt) } as const;
  const removed = await writeEntry(removal, entry);
  if (!removed) return failure("This entry changed in another session. Refresh and try again.", 409);
  if (entry.cover) await deleteCover(entry.cover);
  return Response.json({ removed: id }, { headers: { "Cache-Control": "no-store" } });
}

async function saveSettings(form: FormData) {
  const schema = z.object({
    partnerName: z.string().trim().max(100),
    partnerUrl: secureUrl,
  }).refine(value => !value.partnerUrl || !!value.partnerName, "Enter the digital partner’s name.");
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return failure(parsed.error.issues[0].message, 400);

  await getDb().insert(studioSettings).values({ id: "studio", ...parsed.data })
    .onDuplicateKeyUpdate({ set: parsed.data });
  return Response.json({ settings: parsed.data }, { headers: { "Cache-Control": "no-store" } });
}

async function saveContent(form: FormData) {
  const section = form.get("section");
  const input = form.get("value");
  if ((section !== "studio" && section !== "services" && section !== "collaborations") || typeof input !== "string" || input.length > 60000) {
    return failure("Invalid website content.", 400);
  }
  let value: unknown;
  try { value = JSON.parse(input); }
  catch { return failure("Invalid website content.", 400); }
  if (section === "services") return saveServices(form, value);
  const parsed = sectionSchemas[section].safeParse(value);
  if (!parsed.success) return failure(parsed.error.issues[0].message, 400);
  const content = { value: JSON.stringify(parsed.data), revision: crypto.randomUUID() };
  await getDb().insert(siteContent).values({ section, ...content })
    .onDuplicateKeyUpdate({ set: content });
  return Response.json({ content: parsed.data }, { headers: { "Cache-Control": "no-store" } });
}

async function saveServices(form: FormData, value: unknown) {
  const parsed = servicesSchema.safeParse(value);
  if (!parsed.success) return failure(parsed.error.issues[0].message, 400);
  const db = getDb();
  const [stored] = await db.select().from(siteContent).where(eq(siteContent.section, "services")).limit(1);
  const previous = servicesSchema.safeParse(parseContentValue(stored?.value));
  const covers = new Set((previous.success ? previous.data : defaultContent.services).map(service => service.cover));
  if (parsed.data.some(item => isUploadedCover(item.cover) && !covers.has(item.cover))) {
    return failure("One of the selected service covers is unavailable. Refresh and try again.", 409);
  }

  const uploads: string[] = [];
  let uploadedBytes = 0;
  for (const index of parsed.data.keys()) {
    const input = form.get(`serviceCover_${index}`);
    if (input instanceof File) uploadedBytes += input.size;
    if (uploadedBytes > 3 * maxCoverBytes) return failure("Upload up to 15 MB of service images at a time.", 413);
  }
  try {
    for (const [index, item] of parsed.data.entries()) {
      const uploaded = await saveCover(form.get(`serviceCover_${index}`));
      if (uploaded) {
        uploads.push(uploaded);
        item.cover = uploaded;
      }
    }
  } catch (error) {
    await Promise.all(uploads.map(deleteCover));
    throw error;
  }

  const content = { value: JSON.stringify(parsed.data), revision: crypto.randomUUID() };
  let saved = false;
  if (stored) {
    const [result] = await db.update(siteContent).set(content)
      .where(and(eq(siteContent.section, "services"), eq(siteContent.revision, stored.revision)));
    saved = result.affectedRows > 0;
  } else {
    try {
      await db.insert(siteContent).values({ section: "services", ...content });
      saved = true;
    } catch (error) {
      if (!isDuplicateKey(error)) throw error;
    }
  }
  if (!saved) {
    await Promise.all(uploads.map(deleteCover));
    return failure("Services changed in another session. Refresh and try again.", 409);
  }
  const current = new Set(parsed.data.map(service => service.cover));
  await Promise.all([...covers].filter(cover => !current.has(cover)).map(deleteCover));
  return Response.json({ content: parsed.data }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!adminRequestOrigin(request)) return failure("Open Studio Admin directly and try again.", 403);
  if (!await getPortfolioAdmin()) return failure("Studio administrator access is required.", 403);
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data;")) return failure("Unsupported request format.", 415);
  if (Number(request.headers.get("content-length")) > 3 * maxCoverBytes + 128 * 1024) return failure("Upload up to 15 MB of images at a time.", 413);

  try {
    const form = await request.formData();
    switch (form.get("action")) {
      case "save": return await saveEntry(form);
      case "remove": return await removeEntry(form);
      case "content": return await saveContent(form);
      case "settings": return await saveSettings(form);
      default: return failure("Unknown action.", 400);
    }
  } catch (error) {
    if (error instanceof CoverError) return failure(error.message, error.status);
    console.error("Portfolio admin request failed", error);
    return failure("The change could not be saved. Please try again.", 500);
  }
}
