import { toAssetPath } from "@/utils/asset-path";

export function productImagePaths(url: string, code: string) {
  const source = toAssetPath(url);
  const match = /^products\/[^/\\]+\.(webp|png|avif|jpe?g)$/i.exec(source);
  if (!match) throw new Error("Selecciona una imagen válida de productos.");
  return { source, target: `products/${code.toLowerCase()}.${match[1].toLowerCase()}` };
}
