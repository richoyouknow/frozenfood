# Panduan Reuse: Upload Foto Vercel Blob + Link Custom ke WhatsApp

Dokumen ini berisi ringkasan arsitektur, daftar file, dan langkah pemasangan ulang fitur **unggah foto dengan kompresi client-side + Vercel Blob + link domain sendiri ke WhatsApp** untuk dipakai di proyek Next.js (App Router) lainnya.

---

## 1. Fitur Utama
- **Validasi & Kompresi Client-Side:** Format `JPG/PNG/WEBP`, maks. `5MB`, otomatis dikompresi di browser via `<canvas>` (maks. lebar `1280px`, kualitas `0.8`).
- **UI Dropzone & Preview:** Mendukung klik (kamera/galeri di HP) dan drag-and-drop, menampilkan preview foto, nama file, ukuran file, serta tombol **Ganti Foto** dan **Hapus**.
- **Upload Paralel ke Vercel Blob:** Mengunggah semua lampiran secara paralel lewat `/api/upload` sebelum membuka WhatsApp.
- **Link Custom Domain Sendiri:** URL foto memakai domain aplikasi sendiri (`/dokumen/<jenis>-<slug>-<16hex>.<ext>`), bukan URL acak `vercel-storage.com`.
- **Keamanan & Auto-Hapus:**
  - `ttlDays: 30` (foto otomatis terhapus permanen setelah 30 hari).
  - `useCache: false` + `Cache-Control: private, no-store, max-age=0` (file yang sudah dihapus langsung `404`).
  - `X-Robots-Tag: noindex, nofollow, noimageindex` & `X-Content-Type-Options: nosniff`.
  - Mendukung store **Public** maupun **Private** melalui env `BLOB_ACCESS`.

---

## 2. Daftar File yang Disalin ke Proyek Baru

Salin 4 file berikut dari proyek ini:

1. `lib/image-upload.ts`
   - `MAX_IMAGE_SIZE_BYTES`, `ALLOWED_IMAGE_TYPES`, `PhotoAsset`
   - `validateImageFile`, `compressImage`, `formatFileSize`, `uploadImageToBlob`
2. `components/PhotoUploadField.tsx`
   - Komponen dropzone & preview foto (`PhotoUploadField`)
3. `app/api/upload/route.ts`
   - Handler `POST` untuk validasi server-side dan upload ke Vercel Blob (`put`)
4. `app/dokumen/[filename]/route.ts`
   - Handler `GET` untuk menyajikan gambar secara `inline` dari Vercel Blob (`get`)

Sebagai contoh integrasi di form, lihat `components/Registration.tsx`.

---

## 3. Instalasi di Proyek Baru

### A. Pasang Dependensi
Pastikan proyek sudah memakai Tailwind CSS dan `lucide-react`, lalu pasang `@vercel/blob`:

```bash
npm install @vercel/blob
```

### B. Setup Vercel Blob di Dashboard Vercel
1. Buka proyek Anda di **Vercel Dashboard** → tab **Storage** → **Create Database** → pilih **Blob**.
2. Pilih tipe akses store (**Public** atau **Private**):
   - Jika memilih **Private** (disarankan untuk dokumen sensitif seperti KTP), tambahkan `BLOB_ACCESS=private` di Environment Variables.
   - Jika memilih **Public**, biarkan `BLOB_ACCESS` kosong (default `"public"`).
3. Hubungkan store ke proyek Vercel Anda dan **centang** `Add a read-write token env var to this connection` agar `BLOB_READ_WRITE_TOKEN` otomatis dibuat.
4. Lakukan **Redeploy** setelah menghubungkan storage.

### C. Testing di `localhost`
Buat file `.env.local` di root proyek baru:

```env
BLOB_READ_WRITE_TOKEN=vercel_blob_rw_xxxxxxxxx

# Aktifkan baris di bawah jika Blob store bertipe Private:
# BLOB_ACCESS=private
```

Atau tarik langsung via Vercel CLI:

```bash
npx vercel env pull .env.local
```

Lalu jalankan ulang `npm run dev`.

---

## 4. Contoh Pemakaian di Form

```tsx
const [ktpPhoto, setKtpPhoto] = useState<PhotoAsset | null>(null);
const [lokasiPhoto, setLokasiPhoto] = useState<PhotoAsset | null>(null);

// Saat submit:
const [ktpUrl, lokasiUrl] = await Promise.all([
  uploadImageToBlob(ktpPhoto.file, "ktp", namaToko),
  uploadImageToBlob(lokasiPhoto.file, "lokasi", namaToko),
]);

const message = `...
*Lampiran Dokumen:*
• Foto KTP: ${ktpUrl}
• Foto Lokasi Usaha: ${lokasiUrl}`;

const whatsappUrl = `https://wa.me/628XXXXXXXXXX?text=${encodeURIComponent(message)}`;
window.open(whatsappUrl, "_blank", "noopener,noreferrer");
```

---

## 5. Cara Menghapus Foto Secara Manual
- Buka **Vercel Dashboard → Storage → [Nama Blob Store] → Browser / Files → folder `pendaftaran/`**.
- Pilih file yang ingin dihapus → klik **Delete**.
- File yang dihapus otomatis mengembalikan `404` pada URL `/dokumen/...`.

---

## 6. Prompt Cepat untuk Dipakai di Chat Proyek Baru

Jika Anda membuka chat baru di proyek lain, Anda cukup menyalin 4 file di atas lalu kirim prompt seperti ini:

> "Saya sudah menyalin `lib/image-upload.ts`, `components/PhotoUploadField.tsx`, `app/api/upload/route.ts`, dan `app/dokumen/[filename]/route.ts`. Tolong pasang `@vercel/blob` dan integrasikan upload 2 foto tersebut ke formulir di komponen `[NAMA_KOMPONEN_FORM]` supaya link custom `/dokumen/...` otomatis ikut terkirim ke WhatsApp admin `[NOMOR_WA]`."
