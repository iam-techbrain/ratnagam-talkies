import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { del, put } from "@vercel/blob";
import sharp from "sharp";
import { isBlobUploadedCover, isLocalUploadedCover, isUploadedCover } from "./brand-assets";
import { hasBlobStorage, localStorageDirectory } from "./storage";

export const maxCoverBytes = 2 * 1024 * 1024;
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

async function convertToWebp(bytes: Uint8Array) {
  try {
    const output = await sharp(bytes, { limitInputPixels: 40_000_000 })
      .rotate()
      .webp({ quality: 82 })
      .toBuffer();
    if (output.length >= maxCoverBytes) {
      throw new CoverError("Converted WebP image is still 2 MB or larger. Choose a smaller image.", 400);
    }
    return output;
  } catch (error) {
    if (error instanceof CoverError) throw error;
    console.error("Could not convert uploaded image to WebP", error);
    throw new CoverError("Could not process the uploaded image. Choose a valid JPG, PNG, or WebP file.", 400);
  }
}

export async function saveCover(value: FormDataEntryValue | null) {
  if (!(value instanceof File) || !value.size) return "";
  if (value.size >= maxCoverBytes || !types.has(value.type)) {
    throw new CoverError("Choose a JPG, PNG, or WebP image under 2 MB.");
  }
  const rawBytes = new Uint8Array(await value.arrayBuffer());
  if (detectImage(rawBytes) !== value.type) {
    throw new CoverError("The image does not match its file type.");
  }

  const webpBuffer = await convertToWebp(rawBytes);
  const id = crypto.randomUUID();

  if (hasBlobStorage()) {
    try {
      const blob = await put(`ratnagam/covers/${id}.webp`, webpBuffer, {
        access: "public",
        contentType: "image/webp",
        addRandomSuffix: false,
        cacheControlMaxAge: 31_536_000,
      });
      return blob.url;
    } catch (error) {
      console.error("Could not upload cover image to Vercel Blob", error);
      throw new CoverError("Image storage is unavailable. Check your Vercel Blob configuration.", 503);
    }
  }

  const filename = `${id}.webp`;
  const directory = localStorageDirectory();
  const destination = join(/* turbopackIgnore: true */ directory, filename);
  const temporary = `${destination}.tmp`;
  try {
    await mkdir(directory, { recursive: true, mode: 0o700 });
    await writeFile(temporary, webpBuffer, { flag: "wx", mode: 0o600 });
    await rename(temporary, destination);
  } catch (error) {
    await rm(temporary, { force: true }).catch(console.error);
    console.error("Could not write studio artwork", error);
    throw new CoverError("Image storage is unavailable. Check the upload directory settings.", 503);
  }
  return `${coverPrefix}${filename}`;
}

export async function readCover(cover: string) {
  if (!isLocalUploadedCover(cover)) return null;
  const filename = basename(cover.slice(coverPrefix.length));
  try {
    const bytes = await readFile(/* turbopackIgnore: true */ join(/* turbopackIgnore: true */ localStorageDirectory(), filename));
    const type = detectImage(bytes);
    return type ? { bytes, type } : null;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function deleteCover(cover: string) {
  if (!isUploadedCover(cover)) return;
  if (isBlobUploadedCover(cover)) {
    if (!hasBlobStorage()) return;
    try {
      await del(cover);
    } catch (error) {
      console.error("Could not remove unused Vercel Blob cover", error);
    }
    return;
  }

  const filename = basename(cover.slice(coverPrefix.length));
  try {
    await rm(join(/* turbopackIgnore: true */ localStorageDirectory(), filename), { force: true });
  } catch (error) {
    console.error("Could not remove unused studio artwork", error);
  }
}
