export const brandAssets = [
  { name: "Red emblem", src: "/media/brand/emblem-red.webp" },
  { name: "White emblem", src: "/media/brand/emblem-white.webp" },
  { name: "Red studio logo", src: "/media/brand/combination-red.webp" },
  { name: "White studio logo", src: "/media/brand/combination-white.webp" },
  { name: "Red wordmark", src: "/media/brand/wordmark-red.webp" },
  { name: "White wordmark", src: "/media/brand/wordmark-white.webp" },
  { name: "Monochrome logo", src: "/media/brand/monochromatic.webp" },
  { name: "Inverse monochrome logo", src: "/media/brand/monochromatic-inverse.webp" },
  { name: "Secondary logo", src: "/media/brand/secondary.webp" },
  { name: "Secondary logo artwork", src: "/media/brand/secondary-clean.webp" },
  { name: "Brand identity sheet", src: "/media/brand/details.webp" },
] as const;

export function isBrandAsset(path: string) {
  return brandAssets.some(asset => asset.src === path);
}

export function isUploadedCover(path: string) {
  return /^\/media\/cover\/[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(path);
}
