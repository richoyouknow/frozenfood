import { BlobNotFoundError, get } from "@vercel/blob";

const SAFE_FILENAME_PATTERN = /^[a-z0-9-]+\.(jpg|jpeg|png|webp)$/i;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> }
) {
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) {
    return new Response("Konfigurasi penyimpanan foto belum aktif.", {
      status: 500,
    });
  }

  const { filename } = await params;

  if (!filename || !SAFE_FILENAME_PATTERN.test(filename)) {
    return new Response("Nama file tidak valid.", { status: 400 });
  }

  try {
    const blobAccess =
      process.env.BLOB_ACCESS === "private" ? "private" : "public";
    const result = await get(`pendaftaran/${filename}`, {
      access: blobAccess,
      useCache: false,
    });

    if (!result || result.statusCode !== 200) {
      return new Response("Foto tidak ditemukan atau sudah kedaluwarsa.", {
        status: 404,
      });
    }

    return new Response(result.stream, {
      status: 200,
      headers: {
        "Content-Type": result.blob.contentType || "image/jpeg",
        "Content-Disposition": `inline; filename="${filename}"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Robots-Tag": "noindex, nofollow, noimageindex",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof BlobNotFoundError) {
      return new Response("Foto tidak ditemukan atau sudah kedaluwarsa.", {
        status: 404,
      });
    }
    return new Response("Gagal memuat foto.", { status: 500 });
  }
}
