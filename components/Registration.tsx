"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle, CheckCircle2, ExternalLink, Loader2, Send } from "lucide-react";
import PhotoUploadField from "@/components/PhotoUploadField";
import { PhotoAsset, uploadImageToBlob } from "@/lib/image-upload";

const ADMIN_WHATSAPP_NUMBER = "6285142426660";

const PACKAGE_LABELS: Record<string, string> = {
  paket1: "Paket 1 — Promo",
  paket2: "Paket 2 — Usaha",
  paket3: "Paket 3 — Bisnis",
  paket4: "Paket 4 — Distributor",
};

interface SubmitSuccessState {
  whatsappUrl: string;
  popupBlocked: boolean;
}

export default function Registration({ 
  selectedPackage = "", 
  onPackageChange 
}: { 
  selectedPackage?: string;
  onPackageChange?: (value: string) => void;
}) {
  const [formData, setFormData] = useState({
    namaToko: "",
    listrik: "",
    nomorHp: "",
    alamat: "",
    pembayaran: ""
  });

  const [ktpPhoto, setKtpPhoto] = useState<PhotoAsset | null>(null);
  const [lokasiPhoto, setLokasiPhoto] = useState<PhotoAsset | null>(null);
  const [ktpError, setKtpError] = useState<string | null>(null);
  const [lokasiError, setLokasiError] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<SubmitSuccessState | null>(null);

  const photoSectionRef = useRef<HTMLDivElement>(null);
  const latestUrlsRef = useRef<{ ktp?: string; lokasi?: string }>({});

  useEffect(() => {
    latestUrlsRef.current = {
      ktp: ktpPhoto?.previewUrl,
      lokasi: lokasiPhoto?.previewUrl,
    };
  }, [ktpPhoto, lokasiPhoto]);

  useEffect(() => {
    return () => {
      if (latestUrlsRef.current.ktp) {
        URL.revokeObjectURL(latestUrlsRef.current.ktp);
      }
      if (latestUrlsRef.current.lokasi) {
        URL.revokeObjectURL(latestUrlsRef.current.lokasi);
      }
    };
  }, []);

  const handleKtpChange = (asset: PhotoAsset | null, error?: string | null) => {
    if (ktpPhoto?.previewUrl && ktpPhoto.previewUrl !== asset?.previewUrl) {
      URL.revokeObjectURL(ktpPhoto.previewUrl);
    }
    setKtpPhoto(asset);
    setKtpError(error ?? null);
    setSubmitError(null);
    setSubmitSuccess(null);
  };

  const handleLokasiChange = (asset: PhotoAsset | null, error?: string | null) => {
    if (lokasiPhoto?.previewUrl && lokasiPhoto.previewUrl !== asset?.previewUrl) {
      URL.revokeObjectURL(lokasiPhoto.previewUrl);
    }
    setLokasiPhoto(asset);
    setLokasiError(error ?? null);
    setSubmitError(null);
    setSubmitSuccess(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);
    setSubmitSuccess(null);

    const { namaToko, listrik, nomorHp, alamat, pembayaran } = formData;

    const missingFields =
      !namaToko.trim() ||
      !listrik.trim() ||
      !nomorHp.trim() ||
      !alamat.trim() ||
      !selectedPackage ||
      !pembayaran;

    let hasPhotoError = false;
    if (!ktpPhoto) {
      setKtpError("Foto KTP Calon Mitra wajib diunggah.");
      hasPhotoError = true;
    } else {
      setKtpError(null);
    }

    if (!lokasiPhoto) {
      setLokasiError("Foto Rumah / Tempat Usaha wajib diunggah.");
      hasPhotoError = true;
    } else {
      setLokasiError(null);
    }

    if (missingFields || hasPhotoError || !ktpPhoto || !lokasiPhoto) {
      setSubmitError("Mohon lengkapi semua data wajib dan unggah kedua foto sebelum mengirim pendaftaran.");
      if (hasPhotoError) {
        photoSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    setIsSubmitting(true);

    try {
      const [ktpUrl, lokasiUrl] = await Promise.all([
        uploadImageToBlob(ktpPhoto.file, "ktp", namaToko),
        uploadImageToBlob(lokasiPhoto.file, "lokasi", namaToko),
      ]);

      const selectedPackageLabel =
        PACKAGE_LABELS[selectedPackage] || selectedPackage || "Belum dipilih";

      const message = `Halo Tim Frozen Food, saya ingin mendaftar sebagai mitra.

*Detail Pendaftaran:*
- *Nama Toko:* ${namaToko.trim() || "-"}
- *Kapasitas Listrik:* ${listrik.trim() || "-"} Watt
- *Nomor HP:* ${nomorHp.trim() || "-"}
- *Alamat Lengkap:* ${alamat.trim() || "-"}
- *Pilihan Paket:* ${selectedPackageLabel}
- *Metode Pembayaran:* ${pembayaran.toUpperCase() || "-"}

*Lampiran Dokumen:*
• Foto KTP: ${ktpUrl}
• Foto Lokasi Usaha: ${lokasiUrl}

Mohon dibantu proses selanjutnya. Terima kasih.`;

      const encodedMessage = encodeURIComponent(message);
      const whatsappUrl = `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodedMessage}`;

      const openedWindow = window.open(whatsappUrl, "_blank", "noopener,noreferrer");
      setSubmitSuccess({
        whatsappUrl,
        popupBlocked: !openedWindow,
      });
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengunggah foto. Silakan coba lagi.";
      setSubmitError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (submitError) setSubmitError(null);
    if (submitSuccess) setSubmitSuccess(null);
  };
  return (
    <section id="daftar" className="py-32 bg-white relative">
      <div className="container mx-auto px-6 md:px-12">
        
        <div className="text-center mb-12">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-sm font-bold text-primary tracking-widest uppercase mb-4"
          >
            Formulir Pendaftaran
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-4xl font-display font-medium text-navy leading-tight mb-6"
          >
            Mulai Langkah Pertama Menuju Kebebasan Finansial.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="max-w-2xl mx-auto space-y-2"
          >
            <p className="text-ink-muted font-light text-lg">
              Tanpa ribet produksi, tanpa pengalaman pun bisa langsung mulai!
            </p>
            <p className="text-primary font-medium text-lg">
              Gabung sekarang dan mulai usaha frozen food Anda hari ini!
            </p>
          </motion.div>
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-3xl mx-auto bg-white p-8 md:p-12 rounded-[2.5rem] clean-shadow border-2 border-slate-100 shadow-2xl shadow-navy/5"
        >
          <form onSubmit={handleSubmit} className="space-y-8">
            
            {/* Informasi Dasar & Listrik */}
            <div className="grid md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-xs font-bold text-navy tracking-wide uppercase">Nama Toko Calon Mitra</label>
                <input 
                  type="text" 
                  name="namaToko"
                  value={formData.namaToko}
                  onChange={handleInputChange}
                  required
                  className="w-full bg-slate-50 border border-slate-100 px-5 py-4 rounded-2xl text-navy focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all font-light"
                  placeholder="Contoh: Frozen Food Berkah"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-navy tracking-wide uppercase">Kapasitas Listrik (Watt)</label>
                <input 
                  type="text" 
                  name="listrik"
                  value={formData.listrik}
                  onChange={handleInputChange}
                  required
                  className="w-full bg-slate-50 border border-slate-100 px-5 py-4 rounded-2xl text-navy focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all font-light"
                  placeholder="Contoh: 1300"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-xs font-bold text-navy tracking-wide uppercase">Nomor HP (WhatsApp)</label>
                <input 
                  type="tel" 
                  name="nomorHp"
                  value={formData.nomorHp}
                  onChange={handleInputChange}
                  required
                  className="w-full bg-slate-50 border border-slate-100 px-5 py-4 rounded-2xl text-navy focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all font-light"
                  placeholder="08..."
                />
              </div>
              <div className="space-y-2 flex flex-col justify-end">
                {/* Empty space for balance or add another field if needed */}
              </div>
            </div>

            {/* Lokasi (Single Field) */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-navy tracking-wide uppercase">Alamat Lengkap Lokasi Usaha</label>
              <textarea 
                name="alamat"
                value={formData.alamat}
                onChange={handleInputChange}
                required
                rows={3}
                className="w-full bg-slate-50 border border-slate-100 px-5 py-4 rounded-2xl text-navy focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all font-light resize-none"
                placeholder="Masukkan Alamat Lengkap (Provinsi, Kota, Kecamatan, Kelurahan, Nama Jalan, dsb.)"
              ></textarea>
            </div>

            {/* Pilihan Paket & Bank */}
            <div className="grid md:grid-cols-2 gap-8 pt-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-navy tracking-wide uppercase">Pilihan Paket Kemitraan</label>
                <div className="relative">
                  <select 
                    value={selectedPackage}
                    onChange={(e) => {
                      onPackageChange?.(e.target.value);
                      if (submitError) setSubmitError(null);
                      if (submitSuccess) setSubmitSuccess(null);
                    }}
                    required
                    disabled={isSubmitting}
                    className="w-full bg-slate-50 border border-slate-100 px-5 py-4 rounded-2xl text-navy focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all font-light appearance-none disabled:opacity-60"
                  >
                    <option value="" disabled>Pilih Paket...</option>
                    <option value="paket1">Paket 1 — Promo</option>
                    <option value="paket2">Paket 2 — Usaha</option>
                    <option value="paket3">Paket 3 — Bisnis</option>
                    <option value="paket4">Paket 4 — Distributor</option>
                  </select>
                  <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-navy tracking-wide uppercase">Metode Pembayaran</label>
                <div className="relative">
                  <select 
                    name="pembayaran"
                    value={formData.pembayaran}
                    onChange={handleInputChange}
                    required
                    disabled={isSubmitting}
                    className="w-full bg-slate-50 border border-slate-100 px-5 py-4 rounded-2xl text-navy focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all font-light appearance-none disabled:opacity-60"
                  >
                    <option value="" disabled>Pilih Metode Pembayaran...</option>
                    <optgroup label="Transfer Bank">
                      <option value="bca">BCA</option>
                      <option value="mandiri">Mandiri</option>
                      <option value="bni">BNI</option>
                      <option value="bri">BRI</option>
                      <option value="bsi">BSI</option>
                      <option value="cimb">CIMB Niaga</option>
                      <option value="permata">Permata Bank</option>
                      <option value="danamon">Bank Danamon</option>
                    </optgroup>
                    <optgroup label="E-Wallet">
                      <option value="gopay">GoPay</option>
                      <option value="ovo">OVO</option>
                      <option value="dana">Dana</option>
                      <option value="linkaja">LinkAja</option>
                      <option value="shopeepay">ShopeePay</option>
                      <option value="astrapay">AstraPay</option>
                      <option value="isaku">iSaku</option>
                      <option value="qris">QRIS</option>
                    </optgroup>
                    <option value="lainnya">Lainnya</option>
                  </select>
                  <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Lampiran Foto KTP & Lokasi Usaha */}
            <div ref={photoSectionRef} className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
              <PhotoUploadField
                id="foto-ktp"
                label="Foto KTP Calon Mitra"
                helperText="Pastikan NIK dan nama terlihat jelas & tidak buram (JPG/PNG/WEBP, Maks. 5MB)."
                value={ktpPhoto}
                error={ktpError}
                disabled={isSubmitting}
                required
                onChange={handleKtpChange}
              />
              <PhotoUploadField
                id="foto-lokasi"
                label="Foto Rumah / Tempat Usaha"
                helperText="Tampilkan tampak depan rumah, toko, warung, atau kios yang akan digunakan untuk berjualan (Maks. 5MB)."
                value={lokasiPhoto}
                error={lokasiError}
                disabled={isSubmitting}
                required
                onChange={handleLokasiChange}
              />
            </div>

            {/* Catatan Penting */}
            <div className="mt-8 bg-slate-50 rounded-2xl p-6 md:p-8 border border-slate-100">
              <h4 className="text-sm font-bold text-navy uppercase tracking-wider mb-4 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary"></span>
                Catatan Penting:
              </h4>
              <ul className="space-y-3">
                <li className="flex gap-3 text-sm text-ink-muted leading-relaxed font-light">
                  <span className="text-primary mt-1">•</span>
                  Foto KTP dan Foto Lokasi Usaha akan otomatis diunggah dan dilampirkan ke pesan WhatsApp admin saat Anda menekan tombol &quot;Kirim Pendaftaran&quot;.
                </li>
                <li className="flex gap-3 text-sm text-ink-muted leading-relaxed font-light">
                  <span className="text-primary mt-1">•</span>
                  Pastikan Semua data yang dimasukkan sudah benar
                </li>
                <li className="flex gap-3 text-sm text-ink-muted leading-relaxed font-light">
                  <span className="text-primary mt-1">•</span>
                  Tim kami akan menghubungi anda segera untuk konfirmasi setelah data di verifikasi
                </li>
                <li className="flex gap-3 text-sm text-ink-muted leading-relaxed font-light">
                  <span className="text-primary mt-1">•</span>
                  Proses pendaftaran kemitraan tidak menggunakan sistem pembayaran di tempat (COD), Pembayaran dilakukan melalui rekening resmi perusahaan setelah pengajian di ACC.
                </li>
              </ul>
            </div>

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
              >
                <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-600" />
                <p className="leading-relaxed">{submitError}</p>
              </div>
            )}

            {submitSuccess && (
              <div
                role="status"
                className="rounded-2xl border border-[#BFD6FF] bg-[#F7FAFF] px-5 py-4 text-sm text-[#0A266C]"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2 size={20} className="shrink-0 mt-0.5 text-[#1668E3]" />
                  <div className="space-y-2">
                    <p className="font-semibold text-[#0A266C]">
                      Foto berhasil diunggah &amp; pesan WhatsApp siap dikirim!
                    </p>
                    <p className="text-xs text-ink-muted leading-relaxed">
                      {submitSuccess.popupBlocked
                        ? "Browser menahan tab otomatis. Silakan klik tombol di bawah untuk membuka WhatsApp admin beserta lampiran foto."
                        : "Anda telah diarahkan ke WhatsApp admin. Jika halaman WhatsApp belum terbuka, klik tombol di bawah."}
                    </p>
                    <a
                      href={submitSuccess.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full bg-[#1668E3] hover:bg-[#0A266C] text-white text-xs font-bold px-4 py-2.5 transition-colors"
                    >
                      <ExternalLink size={14} />
                      Buka WhatsApp Admin
                    </a>
                  </div>
                </div>
              </div>
            )}

            <button 
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-navy hover:bg-primary text-white font-bold py-5 rounded-full transition-all duration-300 flex items-center justify-center gap-3 clean-shadow hover:-translate-y-1 shadow-xl shadow-navy/10 disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:bg-navy"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  Mengunggah foto &amp; menyiapkan WhatsApp...
                </>
              ) : (
                <>
                  <Send size={20} />
                  Kirim Pendaftaran
                </>
              )}
            </button>

          </form>
        </motion.div>

      </div>
    </section>
  );
}
