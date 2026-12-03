import { put } from "@vercel/blob";
import { validateImageFile } from "@/lib/image-upload";

function slugifyShopName(name: string): string {
  const cleaned = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32)
    .replace(/-+$/, "");

  return cleaned || "mitra";
}

function getImageExtension(file: File): string {
  const type = file.type.toLowerCase();
  if (type === "image/webp") return "webp";
  if (type === "image/png") return "png";
  if (type === "image/jpeg") return "jpg";

  const match = file.name.toLowerCase().match(/\.(jpg|jpeg|png|webp)$/);
  if (match) return match[1] === "jpeg" ? "jpg" : match[1];
  return "jpg";
}

export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) {
    return Response.json(
      {
        error:
          "Penyimpanan foto (Vercel Blob) belum terhubung. Aktifkan Vercel Blob di dashboard Vercel dan pastikan BLOB_READ_WRITE_TOKEN tersedia.",
      },
      { status: 500 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const kind = formData.get("kind");
    const namaToko = formData.get("namaToko");

    if (!(file instanceof File)) {
      return Response.json(
        { error: "File foto tidak ditemukan dalam permintaan." },
        { status: 400 }
      );
    }

    const validationError = validateImageFile(file);
    if (validationError) {
      return Response.json({ error: validationError }, { status: 400 });
    }

    const kindPrefix =
      kind === "ktp" ? "ktp" : kind === "lokasi" ? "lokasi" : "dokumen";
    const shopSlug =
      typeof namaToko === "string" ? slugifyShopName(namaToko) : "mitra";
    const uniqueId = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    const ext = getImageExtension(file);

    const fileName = `${kindPrefix}-${shopSlug}-${uniqueId}.${ext}`;
    const pathname = `pendaftaran/${fileName}`;
    const blobAccess =
      process.env.BLOB_ACCESS === "private" ? "private" : "public";

    const blob = await put(pathname, file, {
      access: blobAccess,
      addRandomSuffix: false,
      contentType: file.type || undefined,
      ttlDays: 30,
    });

    return Response.json({
      path: `/dokumen/${fileName}`,
      url: blob.url,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Gagal mengunggah foto ke Vercel Blob.";
    return Response.json({ error: message }, { status: 500 });
  }
}
