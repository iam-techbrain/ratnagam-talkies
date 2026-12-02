import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { isAbsolute, join, resolve } from "node:path";
import { BlobNotFoundError, BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import type { Entry, Settings } from "./portfolio";
import type { Collaborations, Services, StudioContent } from "./studio-content";

const blobStorePath = "ratnagam/data.json";
export const portfolioCacheTag = "portfolio";

export type StoredSections = {
  studio?: StudioContent;
  services?: Services;
  collaborations?: Collaborations;
};

export type PortfolioStore = {
  entries: Entry[];
  content: StoredSections;
  contentRevisions: Partial<Record<keyof StoredSections, string>>;
  settings: Settings;
};

export class StorageError extends Error {
  constructor(message: string, readonly status = 500) { super(message); }
}

export class StorageConflictError extends StorageError {
  constructor(message = "Content changed in another session. Refresh and try again.") {
    super(message, 409);
  }
}

export function hasBlobStorage() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

export function localStorageDirectory() {
  const directory = process.env.UPLOAD_DIR?.trim();
  if (directory && isAbsolute(directory)) return directory;
  if (!directory && process.env.VERCEL !== "1") return resolve("uploads");
  throw new StorageError("Vercel Blob is not configured. Connect a Blob store (BLOB_READ_WRITE_TOKEN) in Vercel.", 503);
}

function emptyStore(): PortfolioStore {
  return {
    entries: [],
    content: {},
    contentRevisions: {},
    settings: { partnerName: "", partnerUrl: "" },
  };
}

function parseStore(raw: string): PortfolioStore {
  if (!raw.trim()) return emptyStore();
  try {
    const parsed = JSON.parse(raw) as Partial<PortfolioStore> | null;
    if (!parsed || typeof parsed !== "object") return emptyStore();
    return {
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
      content: parsed.content && typeof parsed.content === "object" ? parsed.content : {},
      contentRevisions: parsed.contentRevisions && typeof parsed.contentRevisions === "object" ? parsed.contentRevisions : {},
      settings: parsed.settings && typeof parsed.settings === "object"
        ? {
            partnerName: typeof parsed.settings.partnerName === "string" ? parsed.settings.partnerName : "",
            partnerUrl: typeof parsed.settings.partnerUrl === "string" ? parsed.settings.partnerUrl : "",
          }
        : { partnerName: "", partnerUrl: "" },
    };
  } catch {
    return emptyStore();
  }
}

function localStoreFile() {
  return join(/* turbopackIgnore: true */ localStorageDirectory(), "store.json");
}

export async function readFreshStore(): Promise<{ store: PortfolioStore; etag?: string }> {
  if (hasBlobStorage()) {
    try {
      const result = await get(blobStorePath, { access: "public", useCache: false });
      if (!result || result.statusCode !== 200 || !result.stream) {
        return { store: emptyStore(), etag: undefined };
      }
      const text = await new Response(result.stream).text();
      return { store: parseStore(text), etag: result.blob.etag };
    } catch (error) {
      if (error instanceof BlobNotFoundError) return { store: emptyStore(), etag: undefined };
      throw error;
    }
  }

  if (process.env.VERCEL === "1") {
    return { store: emptyStore(), etag: undefined };
  }

  const filePath = localStoreFile();
  try {
    const [text, info] = await Promise.all([readFile(filePath, "utf8"), stat(filePath)]);
    return { store: parseStore(text), etag: String(info.mtimeMs) };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { store: emptyStore(), etag: undefined };
    throw error;
  }
}

export async function writeStore(store: PortfolioStore, etag?: string) {
  const payload = JSON.stringify(store, null, 2);

  if (hasBlobStorage()) {
    try {
      await put(blobStorePath, payload, {
        access: "public",
        contentType: "application/json",
        addRandomSuffix: false,
        allowOverwrite: true,
        cacheControlMaxAge: 60,
        ...(etag ? { ifMatch: etag } : {}),
      });
      return;
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) throw new StorageConflictError();
      throw error;
    }
  }

  const directory = localStorageDirectory();
  const filePath = join(/* turbopackIgnore: true */ directory, "store.json");
  if (etag) {
    try {
      const info = await stat(filePath);
      if (String(info.mtimeMs) !== etag) throw new StorageConflictError();
    } catch (error) {
      if (error instanceof StorageConflictError) throw error;
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }

  const tempPath = `${filePath}.${crypto.randomUUID()}.tmp`;
  await mkdir(directory, { recursive: true, mode: 0o700 });
  try {
    await writeFile(tempPath, payload, { encoding: "utf8", flag: "wx", mode: 0o600 });
    await rename(tempPath, filePath);
  } catch (error) {
    await rm(tempPath, { force: true }).catch(console.error);
    throw error;
  }
}

export const readPublicStore = unstable_cache(
  async () => {
    try {
      return (await readFreshStore()).store;
    } catch (error) {
      console.error("Failed to read portfolio store", error);
      return emptyStore();
    }
  },
  ["ratnagam-portfolio-store"],
  { tags: [portfolioCacheTag], revalidate: 300 },
);

export function revalidatePortfolioCache() {
  revalidateTag(portfolioCacheTag, { expire: 0 });
  revalidatePath("/", "layout");
}
