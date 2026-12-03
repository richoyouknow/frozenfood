"use client";

import { useRef, useState } from "react";
import { Camera, Loader2, RefreshCw, Trash2, AlertCircle } from "lucide-react";
import {
  PhotoAsset,
  compressImage,
  formatFileSize,
  validateImageFile,
} from "@/lib/image-upload";

interface PhotoUploadFieldProps {
  id: string;
  label: string;
  helperText: string;
  value: PhotoAsset | null;
  error?: string | null;
  disabled?: boolean;
  required?: boolean;
  onChange: (asset: PhotoAsset | null, error?: string | null) => void;
}

export default function PhotoUploadField({
  id,
  label,
  helperText,
  value,
  error,
  disabled = false,
  required = true,
  onChange,
}: PhotoUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const resetInputValue = () => {
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const handleFileProcess = async (file: File) => {
    if (disabled || isProcessing) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      resetInputValue();
      onChange(value, validationError);
      return;
    }

    setIsProcessing(true);
    try {
      const compressedFile = await compressImage(file, 1280, 0.8);
      const previewUrl = URL.createObjectURL(compressedFile);

      onChange(
        {
          file: compressedFile,
          previewUrl,
          name: compressedFile.name,
          size: compressedFile.size,
        },
        null
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Gagal memproses foto. Silakan pilih file lain.";
      onChange(value, message);
    } finally {
      setIsProcessing(false);
      resetInputValue();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFileProcess(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (disabled || isProcessing) return;

    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFileProcess(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled && !isProcessing) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleTriggerSelect = () => {
    if (!disabled && !isProcessing) {
      inputRef.current?.click();
    }
  };

  const handleRemove = () => {
    if (disabled || isProcessing) return;
    resetInputValue();
    onChange(null, null);
  };

  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="block text-xs font-bold text-[#0A266C] tracking-wide uppercase"
      >
        {label}{" "}
        {required && <span className="text-red-500 font-bold">*</span>}
      </label>

      <p className="text-xs text-ink-muted font-light leading-relaxed">
        {helperText}
      </p>

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleInputChange}
        disabled={disabled || isProcessing}
        className="sr-only"
      />

      {!value ? (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-label={`Unggah ${label}`}
          onClick={handleTriggerSelect}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleTriggerSelect();
            }
          }}
          onDragEnter={handleDragOver}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`border-dashed border-2 rounded-xl bg-[#F7FAFF] px-5 py-8 text-center transition-all duration-200 select-none ${
            disabled
              ? "opacity-60 cursor-not-allowed border-[#BFD6FF]"
              : isDragging
                ? "border-[#1668E3] bg-[#EBF3FF] ring-4 ring-[#1668E3]/10 cursor-pointer"
                : error
                  ? "border-red-400 bg-red-50/40 hover:border-[#1668E3] cursor-pointer"
                  : "border-[#BFD6FF] hover:border-[#1668E3] hover:bg-[#EFF5FF] cursor-pointer"
          }`}
        >
          <div className="flex flex-col items-center justify-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white border border-[#BFD6FF]/70 shadow-xs flex items-center justify-center text-[#1668E3]">
              {isProcessing ? (
                <Loader2 size={22} className="animate-spin" />
              ) : (
                <Camera size={22} />
              )}
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-[#0A266C]">
                {isProcessing
                  ? "Mengompresi foto..."
                  : "Pilih foto atau tarik file ke sini"}
              </p>
              <p className="text-xs text-ink-muted font-light">
                Format JPG, PNG, WEBP • Maks. 5MB
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div
          className={`rounded-xl border-2 bg-[#F7FAFF] p-3.5 transition-all ${
            error ? "border-red-400" : "border-[#BFD6FF]"
          }`}
        >
          <div className="relative w-full h-44 rounded-lg overflow-hidden bg-white border border-[#BFD6FF]/60 mb-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value.previewUrl}
              alt={`Preview ${label}`}
              className="w-full h-full object-cover"
            />
            {isProcessing && (
              <div className="absolute inset-0 bg-white/80 backdrop-blur-[1px] flex items-center justify-center gap-2 text-xs font-medium text-[#0A266C]">
                <Loader2 size={16} className="animate-spin text-[#1668E3]" />
                <span>Memproses foto...</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 mb-3 px-0.5">
            <p
              className="text-xs font-medium text-[#0A266C] truncate"
              title={value.name}
            >
              {value.name}
            </p>
            <span className="text-xs text-ink-muted shrink-0 font-light">
              {formatFileSize(value.size)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleTriggerSelect}
              disabled={disabled || isProcessing}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-[#BFD6FF] text-[#1668E3] hover:bg-[#EFF5FF] hover:border-[#1668E3] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw size={14} />
              Ganti Foto
            </button>
            <button
              type="button"
              onClick={handleRemove}
              disabled={disabled || isProcessing}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash2 size={14} />
              Hapus
            </button>
          </div>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="text-xs font-medium text-red-600 flex items-start gap-1.5 pt-0.5"
        >
          <AlertCircle size={14} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
