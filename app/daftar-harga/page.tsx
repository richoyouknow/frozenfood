import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PriceListClient from "@/components/PriceListClient";

export const metadata: Metadata = {
  title: "Daftar Harga Terbaru | IndoFrozenFood",
  description:
    "Lihat daftar harga grosir terbaru produk frozen food berdasarkan supplier, minimal pembelian (Min. Qty), harga satuan, dan diskon mitra IndoFrozenFood.",
};

export default function DaftarHargaPage() {
  return (
    <div className="min-h-screen bg-[#fefefe] flex flex-col">
      <Navbar />
      <main className="flex-1">
        <PriceListClient />
      </main>
      <Footer />
    </div>
  );
}
