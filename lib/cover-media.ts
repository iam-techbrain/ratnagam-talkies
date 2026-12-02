import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { isAbsolute, join, resolve } from "node:path";
import { isUploadedCover } from "./brand-assets";

export const maxCoverBytes = 5 * 1024 * 1024;
export const coverPrefix = "/media/cover/";
const types = new Set(["image/jpeg", "image/png", "image/webp"]);

export class CoverError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

function detectImage(data: Uint8Array) {
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return "image/jpeg";
  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => data[index] === byte)) return "image/png";
  if (String.fromCharCode(...data.slice(0, 4)) === "RIFF" && String.fromCharCode(...data.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

function uploadDirectory() {
  const directory = process.env.UPLOAD_DIR?.trim();
  if (directory && isAbsolute(directory)) return directory;
  const local = process.env.SITE_ORIGIN?.startsWith("https://") !== true;
  if (!directory && local) return resolve("uploads");
  throw new CoverError("Image storage is unavailable. Configure an absolute UPLOAD_DIR.", 503);
}

export async function saveCover(value: FormDataEntryValue | null) {
  if (!(value instanceof File) || !value.size) return "";
  if (value.size > maxCoverBytes || !types.has(value.type)) throw new CoverError("Choose a JPG, PNG, or WebP image up to 5 MB.");
  const bytes = new Uint8Array(await value.arrayBuffer());
  if (detectImage(bytes) !== value.type) throw new CoverError("The image does not match its file type.");

  const id = crypto.randomUUID();
  const directory = uploadDirectory();
  const destination = join(/* turbopackIgnore: true */ directory, id);
  const temporary = `${destination}.tmp`;
  try {
    await mkdir(directory, { recursive: true, mode: 0o700 });
    await writeFile(temporary, bytes, { flag: "wx", mode: 0o600 });
    await rename(temporary, destination);
  } catch (error) {
    await rm(temporary, { force: true }).catch(console.error);
    console.error("Could not write studio artwork", error);
    throw new CoverError("Image storage is unavailable. Check the upload directory settings.", 503);
  }
  return `${coverPrefix}${id}`;
}

export async function readCover(cover: string) {
  if (!isUploadedCover(cover)) return null;
  try {
    const bytes = await readFile(/* turbopackIgnore: true */ join(/* turbopackIgnore: true */ uploadDirectory(), cover.slice(coverPrefix.length)));
    const type = detectImage(bytes);
    return type ? { bytes, type } : null;
  } catch (error) {
    if (error instanceof CoverError || (error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function deleteCover(cover: string) {
  if (isUploadedCover(cover)) {
    try {
      await rm(join(/* turbopackIgnore: true */ uploadDirectory(), cover.slice(coverPrefix.length)), { force: true });
    } catch (error) {
      console.error("Could not remove unused studio artwork", error);
    }
  }
}
