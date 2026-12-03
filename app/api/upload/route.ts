import { put } from "@vercel/blob";
import { validateImageFile } from "@/lib/image-upload";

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

    const folderPrefix =
      kind === "ktp" || kind === "lokasi" ? kind : "dokumen";
    const safeFileName = (file.name || "foto.jpg").replace(
      /[^a-zA-Z0-9._-]/g,
      "_"
    );
    const pathname = `pendaftaran/${folderPrefix}-${safeFileName}`;

    const blob = await put(pathname, file, {
      access: "public",
      addRandomSuffix: true,
      contentType: file.type || undefined,
    });

    return Response.json({ url: blob.url });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Gagal mengunggah foto ke Vercel Blob.";
    return Response.json({ error: message }, { status: 500 });
  }
}
