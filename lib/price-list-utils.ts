import { INITIAL_PRICE_SEED, INITIAL_SEED_UPDATED_AT } from "./price-list-seed";
import type { PriceCatalogState, PriceProduct } from "./price-list-types";

export function formatRupiah(value: number | null): string {
  if (value === null || Number.isNaN(value)) {
    return "Hubungi Admin";
  }
  const rounded = Math.round(value);
  return `Rp ${rounded.toLocaleString("id-ID")}`;
}

export function formatNumberId(value: number): string {
  return Math.round(value).toLocaleString("id-ID");
}

export function formatUpdatedAt(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }
  return (
    new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    }).format(date) + " WIB"
  );
}

function createProductId(
  supplier: string,
  namaProduk: string,
  index: number
): string {
  const slug = `${supplier}-${namaProduk}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48);
  return `prd-${index}-${slug}`;
}

export function hydrateSeedCatalog(): PriceCatalogState {
  const products: PriceProduct[] = INITIAL_PRICE_SEED.map(
    ([supplier, namaProduk, rawTiers], idx) => ({
      id: createProductId(supplier, namaProduk, idx),
      supplier,
      namaProduk,
      tiers: rawTiers.map(([minQty, harga, discount]) => ({
        minQty,
        harga,
        discount,
      })),
    })
  );
  return {
    products,
    lastUpdated: INITIAL_SEED_UPDATED_AT,
  };
}

export function getLowestPrice(product: PriceProduct): number | null {
  let lowest: number | null = null;
  for (const tier of product.tiers) {
    if (tier.harga === null) continue;
    if (lowest === null || tier.harga < lowest) {
      lowest = tier.harga;
    }
  }
  return lowest;
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportCatalogToCsv(products: PriceProduct[]): string {
  const header = "Supplier,Nama Produk,Min. Qty,Harga";
  const lines = [header];

  for (const product of products) {
    for (const tier of product.tiers) {
      lines.push(
        [
          escapeCsvCell(product.supplier),
          escapeCsvCell(product.namaProduk),
          String(tier.minQty),
          tier.harga === null ? "-" : String(tier.harga),
        ].join(",")
      );
    }
  }

  return `\uFEFF${lines.join("\r\n")}`;
}
