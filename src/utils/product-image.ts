import { toProductImageUrl } from "@/utils/asset-path";

// Acepta URL completas, rutas locales y los códigos cortos de productos antiguos.
export const resolveProductImage = (value?: string | null) => {
  if (!value) return null;
  if (value.startsWith("http") || value.startsWith("/")) return value;
  const assetCandidate = value.includes("/") ? value : `products/${value}.webp`;
  const resolved = toProductImageUrl(assetCandidate);
  if (resolved.startsWith("http") || resolved.startsWith("/")) return resolved;
  return `/products/${value}.webp`;
};
