// Fotos de la sección "Experiencia de la comunidad" del inicio.
// Por ahora es una lista fija: la primera es propia del sitio y las demás
// salen de la noticia de Imperium Familiaris.
export interface CommunityPhoto {
  src: string;
  alt: string;
  caption: string;
  href?: string;
}

const NEWS_IMAGES = "https://assets.soulsinxtinction.com/news/img";
const FAMILIARIS_NEWS =
  "/noticias/imperium-familiaris-una-noche-de-la-rutina-a-la-magia";

export const communityPhotos: CommunityPhoto[] = [
  {
    src: "/home/souls-comunidad.webp",
    alt: "Jugadores de Souls In Xtinction en una mesa de torneo",
    caption: "Noche de torneo",
  },
  {
    src: `${NEWS_IMAGES}/Huevo%201%20%285%29.jpeg`,
    alt: "Huevo pintado a mano junto a la carta Semilla Primordial",
    caption: "Semilla Primordial",
    href: FAMILIARIS_NEWS,
  },
  {
    src: `${NEWS_IMAGES}/Huevo%201%20%289%29.jpeg`,
    alt: "Huevo pintado a mano junto a la carta Núcleo Ardiente",
    caption: "Núcleo Ardiente",
    href: FAMILIARIS_NEWS,
  },
  {
    src: `${NEWS_IMAGES}/Huevo%201%20%288%29.jpeg`,
    alt: "Huevo decorado con lentejuelas junto a la carta Perla del Océano",
    caption: "Perla del Océano",
    href: FAMILIARIS_NEWS,
  },
  {
    src: `${NEWS_IMAGES}/Huevo%201%20%286%29.jpeg`,
    alt: "Huevo pintado a mano junto a la carta Germen de Muerte",
    caption: "Germen de Muerte",
    href: FAMILIARIS_NEWS,
  },
];
