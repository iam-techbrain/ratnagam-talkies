import { isLocalUploadedCover } from "../../../../lib/brand-assets";
import { coverPrefix, readCover } from "../../../../lib/cover-media";
import { getPortfolioAdmin } from "../../../../lib/portfolio-admin";
import { getCustomContent } from "../../../../lib/portfolio-data";
import { readFreshStore } from "../../../../lib/storage";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const cover = `${coverPrefix}${key}`;
  if (!isLocalUploadedCover(cover)) return new Response(null, { status: 404 });

  const { store } = await readFreshStore();
  const published = store.entries.some(entry => entry.cover === cover && entry.status === "published");
  if (!published) {
    const { services } = await getCustomContent();
    if (!services.some(service => service.cover === cover) && !await getPortfolioAdmin()) {
      return new Response(null, { status: 404 });
    }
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
