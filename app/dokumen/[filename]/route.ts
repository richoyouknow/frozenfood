import { get } from "@vercel/blob";

const SAFE_FILENAME_PATTERN = /^[a-z0-9-]+\.(jpg|jpeg|png|webp)$/i;

export async function GET(
  request: Request,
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
    const result = await get(`pendaftaran/${filename}`, {
      access: "public",
      ifNoneMatch: request.headers.get("if-none-match") ?? undefined,
    });

    if (!result) {
      return new Response("Foto tidak ditemukan.", { status: 404 });
    }

    if (result.statusCode === 304) {
      return new Response(null, {
        status: 304,
        headers: {
          ETag: result.blob.etag,
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    return new Response(result.stream, {
      status: 200,
      headers: {
        "Content-Type": result.blob.contentType || "image/jpeg",
        "Content-Disposition": `inline; filename="${filename}"`,
        "Cache-Control": "public, max-age=31536000, immutable",
        ETag: result.blob.etag,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Gagal memuat foto.", { status: 500 });
  }
}
