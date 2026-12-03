"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen]);

  const navLinks = [
    { name: "Beranda", href: "/" },
    { name: "Tentang Kami", href: "/#tentang" },
    { name: "Paket Usaha", href: "/#paket" },
    { name: "Syarat & Alur", href: "/#syarat" },
    { name: "Daftar Harga", href: "/daftar-harga" },
  ];

  const isDaftarHargaRoute = pathname === "/daftar-harga";

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        isScrolled || isDaftarHargaRoute ? "glass-nav py-4" : "bg-transparent py-6"
      }`}
    >
      <div className="container mx-auto px-6 md:px-12 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 group min-h-[44px]">
          <div className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center transition-transform duration-300 group-hover:scale-105 shrink-0">
            <img
              src="/favicon.ico"
              alt="IndoFrozenFood Logo"
              className="w-full h-full object-cover"
            />
          </div>
          <span className="font-display font-bold text-xl tracking-tight text-navy">
            Indo<span className="text-[#1668E3] font-medium">FrozenFood</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-8 lg:gap-9"
        >
          {navLinks.map((link) => {
            const isActive =
              link.href === "/daftar-harga"
                ? pathname === "/daftar-harga"
                : link.href === "/" && pathname === "/";

            return (
              <Link
                key={link.name}
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                className={`text-sm font-medium transition-colors relative py-2 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:bg-[#1668E3] after:transition-all ${
                  isActive
                    ? "text-navy font-semibold after:w-full"
                    : "text-ink-muted hover:text-navy after:w-0 hover:after:w-full"
                }`}
              >
                {link.name}
              </Link>
            );
          })}
          <Link
            href="/#daftar"
            className="bg-navy hover:bg-navy-light text-white px-6 py-2.5 rounded-full text-sm font-medium transition-all duration-300 clean-shadow hover:-translate-y-0.5 min-h-[44px] inline-flex items-center"
          >
            Daftar Sekarang
          </Link>
        </nav>

        {/* Mobile Menu Button */}
        <button
          type="button"
          className="md:hidden text-navy min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg hover:bg-slate-100 transition-colors"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-label={isMobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-navigation-drawer"
        >
          {isMobileMenuOpen ? (
            <X size={28} strokeWidth={1.5} />
          ) : (
            <Menu size={28} strokeWidth={1.5} />
          )}
        </button>
      </div>

      {/* Mobile Nav */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            id="mobile-navigation-drawer"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="md:hidden bg-white border-b border-slate-100 overflow-hidden absolute top-full left-0 w-full shadow-sm"
          >
            <nav
              aria-label="Navigasi seluler"
              className="flex flex-col py-5 px-6 gap-2"
            >
              {navLinks.map((link) => {
                const isActive =
                  link.href === "/daftar-harga"
                    ? pathname === "/daftar-harga"
                    : link.href === "/" && pathname === "/";
                return (
                  <Link
                    key={link.name}
                    href={link.href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`min-h-[44px] px-3 rounded-lg flex items-center justify-between text-base font-display font-medium transition-colors ${
                      isActive
                        ? "bg-primary-light text-navy font-semibold"
                        : "text-navy hover:bg-slate-50"
                    }`}
                  >
                    <span>{link.name}</span>
                    {isActive && (
                      <span className="text-xs font-sans font-medium text-[#1668E3]">
                        Aktif
                      </span>
                    )}
                  </Link>
                );
              })}
              <Link
                href="/#daftar"
                onClick={() => setIsMobileMenuOpen(false)}
                className="bg-navy hover:bg-navy-light text-white text-center px-4 min-h-[48px] flex items-center justify-center rounded-xl font-medium mt-3 transition-colors"
              >
                Daftar Sekarang
              </Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
