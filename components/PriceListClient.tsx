"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { SortOption } from "@/lib/price-list-types";
import {
  exportCatalogToCsv,
  formatNumberId,
  formatRupiah,
  formatUpdatedAt,
  getLowestPrice,
  hydrateSeedCatalog,
} from "@/lib/price-list-utils";

const PAGE_SIZE = 50;
const CATALOG = hydrateSeedCatalog();

export default function PriceListClient() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSupplier, setSelectedSupplier] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("name-asc");
  const [currentPage, setCurrentPage] = useState(1);

  const supplierSummary = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of CATALOG.products) {
      counts.set(product.supplier, (counts.get(product.supplier) ?? 0) + 1);
    }

    const entries = Array.from(counts.entries()).map(([name, count]) => ({
      name,
      count,
    }));

    const alphabetical = [...entries].sort((a, b) =>
      a.name.localeCompare(b.name, "id")
    );
    const topQuick = [...entries]
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "id"))
      .slice(0, 8);

    return {
      alphabetical,
      topQuick,
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = CATALOG.products.filter((product) => {
      if (selectedSupplier !== "ALL" && product.supplier !== selectedSupplier) {
        return false;
      }
      if (!q) return true;
      return (
        product.namaProduk.toLowerCase().includes(q) ||
        product.supplier.toLowerCase().includes(q)
      );
    });

    const sorted = [...matched];
    sorted.sort((a, b) => {
      if (sortBy === "name-asc") {
        return (
          a.namaProduk.localeCompare(b.namaProduk, "id") ||
          a.supplier.localeCompare(b.supplier, "id")
        );
      }

      const priceA = getLowestPrice(a);
      const priceB = getLowestPrice(b);

      if (priceA === null && priceB === null) {
        return a.namaProduk.localeCompare(b.namaProduk, "id");
      }
      if (priceA === null) return 1;
      if (priceB === null) return -1;

      if (sortBy === "price-asc") {
        return priceA - priceB || a.namaProduk.localeCompare(b.namaProduk, "id");
      }
      return priceB - priceA || a.namaProduk.localeCompare(b.namaProduk, "id");
    });

    return sorted;
  }, [searchQuery, selectedSupplier, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage]);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handleSelectSupplier = (supplier: string) => {
    setSelectedSupplier(supplier);
    setCurrentPage(1);
  };

  const handleSortChange = (nextSort: SortOption) => {
    setSortBy(nextSort);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedSupplier("ALL");
    setSortBy("name-asc");
    setCurrentPage(1);
  };

  const handleExportCsv = () => {
    const targetList =
      filteredProducts.length > 0 &&
      (searchQuery.trim() !== "" || selectedSupplier !== "ALL")
        ? filteredProducts
        : CATALOG.products;

    if (targetList.length === 0) {
      toast.error("Tidak ada data produk untuk didownload");
      return;
    }

    const csv = exportCatalogToCsv(targetList);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `daftar-harga-indofrozenfood-${dateStamp}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(
      `File daftar harga berhasil didownload (${formatNumberId(targetList.length)} produk)`
    );
  };

  const showQuickPills = useMemo(() => {
    const pills = [...supplierSummary.topQuick];
    if (
      selectedSupplier !== "ALL" &&
      !pills.some((p) => p.name === selectedSupplier)
    ) {
      const match = supplierSummary.alphabetical.find(
        (s) => s.name === selectedSupplier
      );
      if (match) {
        pills.unshift(match);
      }
    }
    return pills;
  }, [supplierSummary, selectedSupplier]);

  const startIndex =
    filteredProducts.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, filteredProducts.length);

  return (
    <div className="min-h-screen bg-[#fefefe]">
      {/* Header Halaman yang Ringkas dan Jelas */}
      <section className="pt-28 pb-7 md:pt-32 md:pb-8 bg-slate-50/80 border-b border-slate-200/80">
        <div className="container mx-auto px-5 md:px-12">
          <nav
            aria-label="Breadcrumb"
            className="text-xs font-medium text-ink-muted mb-3"
          >
            <ol className="flex items-center gap-2">
              <li>
                <Link href="/" className="hover:text-navy transition-colors">
                  Beranda
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="text-navy font-semibold">Daftar Harga Terbaru</li>
            </ol>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="max-w-2xl">
              <h1 className="font-display text-3xl md:text-4xl font-bold text-navy tracking-tight">
                Daftar Harga Terbaru
              </h1>
              <p className="text-sm md:text-base text-ink mt-2 leading-relaxed">
                Cek daftar harga grosir produk frozen food dari berbagai merek.
                Makin banyak jumlah pembelian, harga per produk umumnya makin
                hemat.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleExportCsv}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-navy text-sm font-medium inline-flex items-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4 text-[#1668E3]" />
                <span>Download Daftar Harga</span>
              </button>

              <Link
                href="/#daftar"
                className="min-h-[44px] px-5 rounded-xl bg-navy hover:bg-navy-light text-white text-sm font-medium inline-flex items-center gap-2 transition-colors"
              >
                Daftar Jadi Mitra
              </Link>
            </div>
          </div>

          {/* Info Ringkas Katalog */}
          <div className="mt-5 pt-4 border-t border-slate-200/80 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-muted">
            <div className="inline-flex items-center gap-1.5 text-navy font-medium">
              <Clock className="w-3.5 h-3.5 text-[#1668E3]" />
              <span>Terakhir diperbarui:</span>
              <span suppressHydrationWarning className="tabular-nums font-semibold">
                {formatUpdatedAt(CATALOG.lastUpdated)}
              </span>
            </div>
            <div className="tabular-nums">
              Tersedia{" "}
              <strong className="text-navy">
                {formatNumberId(CATALOG.products.length)}
              </strong>{" "}
              produk
            </div>
            <div className="tabular-nums">
              Dari{" "}
              <strong className="text-navy">
                {formatNumberId(supplierSummary.alphabetical.length)}
              </strong>{" "}
              merek &amp; supplier
            </div>
          </div>
        </div>
      </section>

      {/* Konten Utama */}
      <section className="py-6 md:py-8">
        <div className="container mx-auto px-5 md:px-12 space-y-5">
          {/* Panel Pencarian & Filter dengan Label Jelas */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 md:p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
              {/* Cari Produk */}
              <div className="md:col-span-5 space-y-1.5">
                <label
                  htmlFor="price-search-input"
                  className="block text-xs font-semibold text-navy"
                >
                  Cari Produk atau Merek
                </label>
                <div className="relative">
                  <Search
                    className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="price-search-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder="Contoh: nugget, sosis, gyoza, belfood..."
                    className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm text-navy placeholder:text-ink-muted transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => handleSearchChange("")}
                      aria-label="Hapus pencarian"
                      className="min-w-[36px] min-h-[36px] absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center rounded-lg text-ink-muted hover:text-navy hover:bg-slate-100"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Pilih Merek / Supplier */}
              <div className="md:col-span-4 space-y-1.5">
                <label
                  htmlFor="supplier-select"
                  className="block text-xs font-semibold text-navy"
                >
                  Pilih Merek / Supplier
                </label>
                <select
                  id="supplier-select"
                  value={selectedSupplier}
                  onChange={(e) => handleSelectSupplier(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm text-navy font-medium tabular-nums"
                >
                  <option value="ALL">
                    Semua Merek / Supplier ({formatNumberId(CATALOG.products.length)} produk)
                  </option>
                  {supplierSummary.alphabetical.map((sup) => (
                    <option key={sup.name} value={sup.name}>
                      {sup.name} ({formatNumberId(sup.count)} produk)
                    </option>
                  ))}
                </select>
              </div>

              {/* Urutkan */}
              <div className="md:col-span-3 space-y-1.5">
                <label
                  htmlFor="sort-select"
                  className="block text-xs font-semibold text-navy"
                >
                  Urutkan Daftar
                </label>
                <div className="relative">
                  <ArrowUpDown
                    className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <select
                    id="sort-select"
                    value={sortBy}
                    onChange={(e) => handleSortChange(e.target.value as SortOption)}
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm text-navy font-medium"
                  >
                    <option value="name-asc">Nama Produk (A - Z)</option>
                    <option value="price-asc">Harga Paling Murah</option>
                    <option value="price-desc">Harga Paling Mahal</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Pilihan Cepat Merek Populer */}
            <div className="space-y-2 pt-1 border-t border-slate-100">
              <p className="text-xs font-medium text-ink-muted">
                Pilih cepat merek populer:
              </p>
              <div
                aria-label="Filter cepat merek dan supplier"
                className="flex items-center gap-2 overflow-x-auto pb-1"
              >
                <button
                  type="button"
                  onClick={() => handleSelectSupplier("ALL")}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap inline-flex items-center gap-1.5 border transition-colors shrink-0 ${
                    selectedSupplier === "ALL"
                      ? "bg-navy text-white border-navy"
                      : "bg-slate-50 text-ink border-slate-200 hover:bg-slate-100 hover:text-navy"
                  }`}
                >
                  <span>Semua Merek</span>
                  <span
                    className={`tabular-nums px-1.5 py-0.5 rounded-full text-[11px] ${
                      selectedSupplier === "ALL"
                        ? "bg-white/20 text-white"
                        : "bg-slate-200/80 text-navy"
                    }`}
                  >
                    {formatNumberId(CATALOG.products.length)}
                  </span>
                </button>

                {showQuickPills.map((sup) => {
                  const isActive = selectedSupplier === sup.name;
                  return (
                    <button
                      key={sup.name}
                      type="button"
                      onClick={() =>
                        handleSelectSupplier(isActive ? "ALL" : sup.name)
                      }
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap inline-flex items-center gap-1.5 border transition-colors shrink-0 ${
                        isActive
                          ? "bg-navy text-white border-navy"
                          : "bg-white text-ink border-slate-200 hover:bg-primary-light hover:text-navy hover:border-blue-200"
                      }`}
                    >
                      <span>{sup.name}</span>
                      <span
                        className={`tabular-nums px-1.5 py-0.5 rounded-full text-[11px] ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 text-navy"
                        }`}
                      >
                        {formatNumberId(sup.count)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Info Jumlah Tampil */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted px-1">
            <p className="tabular-nums">
              {filteredProducts.length > 0 ? (
                <>
                  Menampilkan produk ke{" "}
                  <strong className="text-navy">
                    {formatNumberId(startIndex)}-{formatNumberId(endIndex)}
                  </strong>{" "}
                  dari total{" "}
                  <strong className="text-navy">
                    {formatNumberId(filteredProducts.length)}
                  </strong>{" "}
                  produk
                </>
              ) : (
                "Tidak ada produk yang cocok dengan pencarian Anda"
              )}
            </p>

            {(searchQuery !== "" || selectedSupplier !== "ALL") && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-semibold text-[#1668E3] hover:text-navy underline-offset-4 hover:underline min-h-[32px]"
              >
                Tampilkan semua produk
              </button>
            )}
          </div>

          {/* Tampilan Jika Pencarian Kosong */}
          {filteredProducts.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-primary-light text-navy mx-auto flex items-center justify-center">
                <Search className="w-5 h-5" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h2 className="font-display text-lg font-bold text-navy">
                  Produk tidak ditemukan
                </h2>
                <p className="text-sm text-ink-muted leading-relaxed">
                  Kami tidak menemukan produk
                  {searchQuery ? ` dengan kata "${searchQuery}"` : ""}
                  {selectedSupplier !== "ALL"
                    ? ` dari merek ${selectedSupplier}`
                    : ""}
                  . Coba gunakan kata kunci yang lebih singkat atau lihat semua
                  produk.
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="min-h-[44px] px-5 rounded-xl bg-navy hover:bg-navy-light text-white text-sm font-medium transition-colors"
                >
                  Lihat Semua Produk
                </button>
              </div>
            </div>
          )}

          {/* Tampilan Tabel Desktop dengan Header Sticky */}
          {paginatedProducts.length > 0 && (
            <div className="hidden md:block rounded-2xl border border-slate-200 bg-white overflow-x-clip">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr>
                    <th
                      scope="col"
                      className="sticky top-[72px] z-20 bg-slate-50 border-b border-slate-200 px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-600 w-[50%]"
                    >
                      Nama Produk &amp; Merek
                    </th>
                    <th
                      scope="col"
                      className="sticky top-[72px] z-20 bg-slate-50 border-b border-slate-200 px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-600 w-[24%]"
                    >
                      Jumlah Pembelian
                    </th>
                    <th
                      scope="col"
                      className="sticky top-[72px] z-20 bg-slate-50 border-b border-slate-200 px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-600 text-right w-[26%]"
                    >
                      Harga per Produk
                    </th>
                  </tr>
                </thead>

                {paginatedProducts.map((product, productIdx) => {
                  const rowBg =
                    productIdx % 2 === 1 ? "bg-slate-50/45" : "bg-white";
                  const lowestPrice = getLowestPrice(product);
                  const hasMultipleTiers = product.tiers.length > 1;

                  return (
                    <tbody
                      key={product.id}
                      className={`${rowBg} border-t border-slate-200 first:border-t-0`}
                    >
                      {product.tiers.map((tier, tierIdx) => {
                        const isFirst = tierIdx === 0;
                        const isBestBulkTier =
                          hasMultipleTiers &&
                          tierIdx > 0 &&
                          tier.harga !== null &&
                          lowestPrice !== null &&
                          tier.harga === lowestPrice;

                        return (
                          <tr
                            key={`${product.id}-${tier.minQty}`}
                            className={
                              !isFirst ? "border-t border-slate-100" : undefined
                            }
                          >
                            {isFirst && (
                              <td
                                rowSpan={product.tiers.length}
                                className="px-5 py-4 align-top"
                              >
                                <div className="space-y-1.5">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-primary-light text-navy text-[11px] font-semibold tracking-wide">
                                      {product.supplier}
                                    </span>
                                    {hasMultipleTiers && (
                                      <span className="text-[11px] text-ink-muted tabular-nums">
                                        {product.tiers.length} pilihan jumlah beli
                                      </span>
                                    )}
                                  </div>
                                  <div className="font-display font-bold text-[15px] text-navy leading-snug">
                                    {product.namaProduk}
                                  </div>
                                </div>
                              </td>
                            )}

                            <td className="px-5 py-3 align-middle">
                              <span className="text-sm font-medium text-ink tabular-nums">
                                Beli minimal {formatNumberId(tier.minQty)}
                              </span>
                            </td>

                            <td className="px-5 py-3 text-right align-middle tabular-nums">
                              <div className="inline-flex items-center justify-end gap-2">
                                {isBestBulkTier && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#065F46] text-[11px] font-semibold">
                                    <Sparkles className="w-3 h-3" />
                                    Paling Hemat
                                  </span>
                                )}
                                {tier.harga === null ? (
                                  <span className="text-xs font-medium text-ink-muted">
                                    Hubungi Admin
                                  </span>
                                ) : (
                                  <span className="text-sm font-bold text-navy">
                                    {formatRupiah(tier.harga)}
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  );
                })}
              </table>
            </div>
          )}

          {/* Tampilan Kartu Ringkas di Layar HP */}
          {paginatedProducts.length > 0 && (
            <div className="md:hidden space-y-3">
              {paginatedProducts.map((product) => {
                const lowestPrice = getLowestPrice(product);
                const hasMultipleTiers = product.tiers.length > 1;

                return (
                  <article
                    key={product.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-primary-light text-navy text-[11px] font-semibold tracking-wide max-w-full truncate">
                          {product.supplier}
                        </span>
                        {hasMultipleTiers && (
                          <span className="text-[11px] text-ink-muted tabular-nums">
                            {product.tiers.length} pilihan jumlah beli
                          </span>
                        )}
                      </div>
                      <h3 className="font-display font-bold text-base text-navy leading-snug break-words">
                        {product.namaProduk}
                      </h3>
                    </div>

                    <div className="rounded-xl border border-slate-100 bg-slate-50/75 overflow-hidden">
                      <div className="px-3.5 py-2 border-b border-slate-100 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        <span>Jumlah Beli</span>
                        <span>Harga</span>
                      </div>

                      <div className="divide-y divide-slate-100">
                        {product.tiers.map((tier, tierIdx) => {
                          const isBestBulkTier =
                            hasMultipleTiers &&
                            tierIdx > 0 &&
                            tier.harga !== null &&
                            lowestPrice !== null &&
                            tier.harga === lowestPrice;

                          return (
                            <div
                              key={tier.minQty}
                              className="px-3.5 py-2.5 flex items-center justify-between gap-2"
                            >
                              <span className="text-xs font-medium text-ink tabular-nums">
                                Minimal {formatNumberId(tier.minQty)}
                              </span>

                              <div className="flex items-center gap-2 shrink-0 tabular-nums">
                                {isBestBulkTier && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#065F46] text-[10px] font-semibold">
                                    Paling Hemat
                                  </span>
                                )}
                                {tier.harga === null ? (
                                  <span className="text-xs font-medium text-ink-muted">
                                    Hubungi Admin
                                  </span>
                                ) : (
                                  <span className="text-sm font-bold text-navy">
                                    {formatRupiah(tier.harga)}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Navigasi Halaman */}
          {totalPages > 1 && (
            <nav
              aria-label="Navigasi halaman daftar harga"
              className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2"
            >
              <span className="text-xs text-ink-muted tabular-nums">
                Halaman <strong className="text-navy">{safePage}</strong> dari{" "}
                <strong className="text-navy">{totalPages}</strong> (50 produk
                per halaman)
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => {
                    setCurrentPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-navy text-sm font-medium inline-flex items-center gap-1 disabled:opacity-40 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Sebelumnya</span>
                </button>

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => {
                    setCurrentPage((p) => Math.min(totalPages, p + 1));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-navy text-sm font-medium inline-flex items-center gap-1 disabled:opacity-40 transition-colors"
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </nav>
          )}
        </div>
      </section>
    </div>
  );
}
