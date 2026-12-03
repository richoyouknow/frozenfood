export interface PriceTier {
  minQty: number;
  harga: number | null;
  discount: number;
}

export interface PriceProduct {
  id: string;
  supplier: string;
  namaProduk: string;
  tiers: PriceTier[];
}

export interface PriceCatalogState {
  products: PriceProduct[];
  lastUpdated: string;
}

export type SortOption = "name-asc" | "price-asc" | "price-desc";
