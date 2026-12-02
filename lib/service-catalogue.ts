const serviceArtwork = new Map([
  ["Film & Animation", "/media/production.webp"],
  ["Advertising", "/media/docudrama.webp"],
  ["Music Videos", "/media/hero.webp"],
]);

export function serviceImage(title: string, cover: string) {
  return cover || serviceArtwork.get(title) || "";
}

export function serviceCatalogueUrl(title?: string) {
  return title ? `/services?service=${encodeURIComponent(title)}#service-catalog` : "/services#service-catalog";
}
