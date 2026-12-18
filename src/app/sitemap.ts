import type { MetadataRoute } from "next";

const baseUrl = "https://soulsinxtinction.com";

// Secciones públicas. No van /boveda, /laboratorio ni /perfil: robots.txt las excluye.
const sectionRoutes = [
  "/cartas",
  "/productos",
  "/eventos",
  "/torneos",
  "/jugadores",
  "/mazos",
  "/tiendas",
  "/noticias",
  "/como-jugar",
];

// Páginas de producto. Al publicar una expansión nueva se añade aquí su ruta.
const productRoutes = [
  "obsidiana-y-tempestad",
  "avance-etereo",
  "cataclismo",
  "pikingos",
  "memorias-olvidadas",
  "imperium-draconis",
  "leyendas-peludas",
  "reinos-de-luthiria",
  "genesis-del-caos",
  "ecos-del-Abismo",
  "mazo-aliens",
  "mazo-angeles",
  "mazo-demonios",
  "mazo-espiritus",
  "mazo-humanos",
  "mazo-demostracion",
  "mazo-demostracion-2",
].map((slug) => `/productos/${slug}`);

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: baseUrl, changeFrequency: "weekly", priority: 1 },
    ...sectionRoutes.map((route) => ({
      url: `${baseUrl}${route}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...productRoutes.map((route) => ({
      url: `${baseUrl}${route}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
