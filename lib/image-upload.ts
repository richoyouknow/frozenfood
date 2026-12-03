export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];

export interface PhotoAsset {
  file: File;
  previewUrl: string;
  name: string;
  size: number;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateImageFile(file: File): string | null {
  const normalizedType = file.type.toLowerCase();
  const lowerName = file.name.toLowerCase();
  const hasValidType = (ALLOWED_IMAGE_TYPES as readonly string[]).includes(
    normalizedType
  );
  const hasValidExtension = ALLOWED_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext)
  );

  if (!hasValidType && !(normalizedType === "" && hasValidExtension)) {
    return "Format file tidak didukung. Gunakan foto berformat JPG, PNG, atau WEBP.";
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return "Ukuran file terlalu besar. Maksimal 5MB per foto.";
  }

  return null;
}

function getCompressedFileName(originalName: string, outputType: string): string {
  const baseName = originalName.replace(/\.[^/.]+$/, "") || "foto";
  if (outputType === "image/webp") return `${baseName}.webp`;
  return `${baseName}.jpg`;
}

export async function compressImage(
  file: File,
  maxWidth = 1280,
  quality = 0.8
): Promise<File> {
  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new window.Image();
      image.onload = () => resolve(image);
      image.onerror = () =>
        reject(new Error("Gagal membaca file gambar. Pastikan file tidak rusak."));
      image.src = objectUrl;
    });

    const naturalWidth = img.naturalWidth || img.width;
    const naturalHeight = img.naturalHeight || img.height;

    if (!naturalWidth || !naturalHeight) {
      throw new Error("Dimensi gambar tidak valid.");
    }

    const scale = naturalWidth > maxWidth ? maxWidth / naturalWidth : 1;
    const targetWidth = Math.round(naturalWidth * scale);
    const targetHeight = Math.round(naturalHeight * scale);

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return file;
    }

    // Fill white background before drawing so transparent PNGs convert cleanly to JPEG
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const outputType =
      file.type.toLowerCase() === "image/webp" ? "image/webp" : "image/jpeg";

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), outputType, quality);
    });

    if (!blob) {
      return file;
    }

    // Keep original file if already within max width and compression did not shrink it
    if (naturalWidth <= maxWidth && blob.size >= file.size) {
      return file;
    }

    return new File([blob], getCompressedFileName(file.name, outputType), {
      type: outputType,
      lastModified: Date.now(),
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadImageToBlob(
  file: File,
  kind: "ktp" | "lokasi",
  namaToko?: string
): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("kind", kind);
  if (namaToko?.trim()) {
    formData.append("namaToko", namaToko.trim());
  }

  const response = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const apiMessage =
      data && typeof data === "object" && "error" in data && data.error
        ? String(data.error)
        : "Gagal mengunggah foto ke server.";
    throw new Error(apiMessage);
  }

  if (data?.path && typeof data.path === "string") {
    return new URL(data.path, window.location.origin).toString();
  }

  const publicUrl = data?.url;
  if (!publicUrl || typeof publicUrl !== "string") {
    throw new Error("Server tidak mengembalikan link foto yang valid.");
  }

  return publicUrl;
}
