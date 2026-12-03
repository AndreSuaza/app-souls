export type MediaSectionKey =
  | "news-banners"
  | "news-cards"
  | "event-banners"
  | "event-cards"
  | "profile-avatars"
  | "profile-banners"
  | "profile-frames"
  | "profile-stickers"
  | "battle-pass-backgrounds"
  | "battle-pass-rewards"
  | "products"
  | "cards";

type MediaSectionConfig = {
  label: string;
  folder: string;
  maxSizeMb: number;
  allowUpload: boolean;
  allowDelete: boolean;
};

export const MEDIA_SECTION_CONFIG: Record<MediaSectionKey, MediaSectionConfig> =
  {
    "news-banners": {
      label: "Banners",
      folder: "news/banners",
      maxSizeMb: 8,
      allowUpload: true,
      allowDelete: true,
    },
    "news-cards": {
      label: "Cards",
      folder: "news/cards",
      maxSizeMb: 4,
      allowUpload: true,
      allowDelete: true,
    },
    "event-banners": {
      label: "Banners",
      folder: "events/banners",
      maxSizeMb: 8,
      allowUpload: true,
      allowDelete: true,
    },
    "event-cards": {
      label: "Cards",
      folder: "events/cards",
      maxSizeMb: 4,
      allowUpload: true,
      allowDelete: true,
    },
    "profile-avatars": {
      label: "Avatares",
      folder: "profile/avatars",
      maxSizeMb: 2,
      allowUpload: true,
      allowDelete: true,
    },
    "profile-banners": {
      label: "Banners de perfil",
      folder: "profile/banners",
      maxSizeMb: 6,
      allowUpload: true,
      allowDelete: true,
    },
    "profile-frames": {
      label: "Marcos de perfil",
      folder: "profile/frames",
      maxSizeMb: 2,
      allowUpload: true,
      allowDelete: true,
    },
    "profile-stickers": {
      label: "Stickers",
      folder: "profile/stickers",
      maxSizeMb: 2,
      allowUpload: true,
      allowDelete: true,
    },
    "battle-pass-backgrounds": {
      label: "Fondos de pase",
      folder: "battle-pass/backgrounds",
      maxSizeMb: 8,
      allowUpload: true,
      allowDelete: true,
    },
    "battle-pass-rewards": {
      label: "Recompensas de pase",
      folder: "battle-pass/rewards",
      maxSizeMb: 4,
      allowUpload: true,
      allowDelete: true,
    },
    products: {
      label: "Productos",
      folder: "products",
      maxSizeMb: 6,
      allowUpload: true,
      allowDelete: true,
    },
    cards: {
      label: "Cartas",
      folder: "cards",
      maxSizeMb: 2,
      allowUpload: false,
      allowDelete: false,
    },
  };

export const MEDIA_GROUPS: Array<{
  id: string;
  label: string;
  sections: MediaSectionKey[];
}> = [
  {
    id: "news",
    label: "Noticias",
    sections: ["news-banners", "news-cards"],
  },
  {
    id: "events",
    label: "Eventos",
    sections: ["event-banners", "event-cards"],
  },
  {
    id: "products",
    label: "Productos",
    sections: ["products"],
  },
];
