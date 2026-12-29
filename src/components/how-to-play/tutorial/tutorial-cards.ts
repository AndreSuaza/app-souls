// Cartas del tutorial, tomadas de Obsidiana y Tempestad. Van fijas en el
// código para que la página no consulte la base de datos.
export const TUTORIAL_CARDS = {
  alma: { name: "Alma de Quetzalcóatl", image: "cards/OYT-039-9939.webp" },
  miztli: { name: "Miztli", image: "cards/OYT-027-9927.webp" },
  coatl: { name: "Coatl, Sacerdote", image: "cards/OYT-024-9924.webp" },
  equilibrio: {
    name: "Equilibrio de Almas",
    image: "cards/OYT-057-9732.webp",
  },
  pastel: { name: "Pastel Podrido", image: "cards/OYT-050-0060.webp" },
  cuchilla: { name: "Cuchilla Oscura", image: "cards/OYT-047-2660.webp" },
  nahua: { name: "Nahua, Devota", image: "cards/OYT-030-9930.webp" },
  altar: { name: "Altar de Tezcatlipoca", image: "cards/OYT-028-9928.webp" },
  tzali: { name: "Tzali, Vidente", image: "cards/OYT-029-9929.webp" },
  tezcatlipoca: { name: "Tezcatlipoca", image: "cards/OYT-022-9922.webp" },
  acatl: { name: "Acatl el Guerrero", image: "cards/OYT-003-9903.webp" },
} as const;

export type TutorialCardKey = keyof typeof TUTORIAL_CARDS;

export const CARD_BACK_IMAGE = "/howtoplay/card-back.webp";
