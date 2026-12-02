import { isUploadedCover } from "../../../../lib/brand-assets";
import { coverPrefix, readCover } from "../../../../lib/cover-media";
import { and, eq } from "drizzle-orm";
import { getDb } from "../../../../db";
import { entries } from "../../../../db/schema";
import { getCustomContent } from "../../../../lib/portfolio-data";
import { getPortfolioAdmin } from "../../../../lib/portfolio-admin";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const cover = `${coverPrefix}${key}`;
  if (!isUploadedCover(cover)) return new Response(null, { status: 404 });
  const [published] = await getDb().select({ id: entries.id }).from(entries)
    .where(and(eq(entries.cover, cover), eq(entries.status, "published"))).limit(1);
  if (!published) {
    const { services } = await getCustomContent();
    if (!services.some(service => service.cover === cover) && !await getPortfolioAdmin()) return new Response(null, { status: 404 });
  }

  const image = await readCover(cover);
  if (!image) return new Response(null, { status: 404 });
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Length": String(image.bytes.length),
  });
  headers.set("Content-Type", image.type);
  return new Response(new Uint8Array(image.bytes), { headers });
}
