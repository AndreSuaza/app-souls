export interface Product {
  id: string;
  index: number;
  code: string;
  name: string;
  releaseDate: string;
  price?: number | null;
  description: string;
  url: string;
  numberCards: number;
  show: boolean;
  visibility?: "PUBLIC" | "HIDDEN" | null;
  status?: "active" | "deleted" | null;
  ProductImage: ProductImage[];
  deckId?: string | null;
}

export interface ProductImage {
  id: string;
  url: string;
  alt: string;
}

export type AdminProductListItem = {
  id: string;
  name: string;
  code: string;
  releaseDate: string;
  index: number;
  show: boolean;
  visibility?: "PUBLIC" | "HIDDEN" | null;
  imageUrl?: string | null;
};

export type AdminProductDetail = {
  linkedCardCount: number;
  id: string;
  name: string;
  code: string;
  releaseDate: string;
  price?: number | null;
  description: string;
  url: string;
  index: number;
  numberCards: number;
  show: boolean;
  visibility?: "PUBLIC" | "HIDDEN" | null;
  imageUrl?: string | null;
  deckId?: string | null;
  deckName?: string | null;
};
