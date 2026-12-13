"use client";

import React, { useState, useEffect, useRef } from "react";
import { createProductReview } from "@/lib/api/ecommerce";
import type { ApiOrderItem, ApiProductReview } from "@/lib/api/types";
import { resolveImageUrl } from "@/lib/api/helpers";
import {
  Star,
  X,
  ImagePlus,
  Video,
  Trash2,
  AlertCircle,
  Loader2,
  Package,
} from "lucide-react";

interface MediaPreviewItem {
  id: string;
  file: File;
  type: "image" | "video";
  previewUrl: string;
}

interface ReviewFormModalProps {
  item: ApiOrderItem;
  onClose: () => void;
  onSuccess: (review: ApiProductReview) => void;
}

const MAX_FILES = 5;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 30 * 1024 * 1024;
const MAX_VIDEO_SECONDS = 60;

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm"];

function getVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(video.duration);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Video tidak dapat dibaca."));
    };
    video.src = url;
  });
}

export default function ReviewFormModal({
  item,
  onClose,
  onSuccess,
}: ReviewFormModalProps) {
  const [rating, setRating] = useState<number | null>(null);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [mediaList, setMediaList] = useState<MediaPreviewItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const mediaListRef = useRef<MediaPreviewItem[]>([]);

  useEffect(() => {
    mediaListRef.current = mediaList;
  }, [mediaList]);

  useEffect(() => {
    return () => {
      mediaListRef.current.forEach((m) => URL.revokeObjectURL(m.previewUrl));
    };
  }, []);

  const hasContent =
    rating !== null || comment.trim().length > 0 || mediaList.length > 0;

  const handleAddFiles = async (
    files: FileList | null,
    expectedKind: "image" | "video"
  ) => {
    if (!files || files.length === 0) return;
    setError(null);

    const remainingSlots = MAX_FILES - mediaList.length;
    if (remainingSlots <= 0) {
      setError(`Maksimal ${MAX_FILES} file gabungan foto dan video per ulasan.`);
      return;
    }

    const selected = Array.from(files).slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      setError(
        `Hanya ${remainingSlots} file lagi yang dapat ditambahkan (maksimal ${MAX_FILES} file).`
      );
    }

    const newItems: MediaPreviewItem[] = [];

    for (const file of selected) {
      if (expectedKind === "image") {
        if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
          setError("Format foto harus JPG, JPEG, PNG, atau WebP.");
          continue;
        }
        if (file.size > MAX_IMAGE_BYTES) {
          setError(`Ukuran foto "${file.name}" melebihi batas 5 MB.`);
          continue;
        }
        newItems.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          file,
          type: "image",
          previewUrl: URL.createObjectURL(file),
        });
      } else {
        if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
          setError("Format video harus MP4 atau WebM.");
          continue;
        }
        if (file.size > MAX_VIDEO_BYTES) {
          setError(`Ukuran video "${file.name}" melebihi batas 30 MB.`);
          continue;
        }
        try {
          const duration = await getVideoDuration(file);
          if (duration > MAX_VIDEO_SECONDS) {
            setError(
              `Durasi video "${file.name}" melebihi batas ${MAX_VIDEO_SECONDS} detik.`
            );
            continue;
          }
        } catch {
          setError(`Video "${file.name}" tidak dapat dibaca atau rusak.`);
          continue;
        }
        newItems.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          file,
          type: "video",
          previewUrl: URL.createObjectURL(file),
        });
      }
    }

    if (newItems.length > 0) {
      setMediaList((prev) => [...prev, ...newItems]);
    }
  };

  const handleRemoveMedia = (id: string) => {
    setMediaList((prev) => {
      const target = prev.find((m) => m.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((m) => m.id !== id);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasContent || isSubmitting) return;

    setError(null);
    setIsSubmitting(true);

    try {
      const created = await createProductReview({
        order_item_id: item.id,
        product_id: item.product_id,
        rating,
        comment: comment.trim() || null,
        mediaFiles: mediaList.map((m) => m.file),
      });
      onSuccess(created);
    } catch (err: any) {
      const apiErrors = err?.response?.data?.errors;
      if (apiErrors && typeof apiErrors === "object") {
        const firstKey = Object.keys(apiErrors)[0];
        const firstMsg = Array.isArray(apiErrors[firstKey])
          ? apiErrors[firstKey][0]
          : apiErrors[firstKey];
        setError(firstMsg || "Gagal mengirim ulasan.");
      } else {
        setError(
          err?.response?.data?.message ||
            "Gagal mengirim ulasan. Silakan coba lagi."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeStar = hoverRating ?? rating ?? 0;

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="bg-white rounded-3xl border border-border max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl animate-in fade-in zoom-in-95 duration-150 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 sm:p-6 border-b border-border/60 bg-brand-warm/50">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-brand-pink font-semibold block">
              Ulasan Produk
            </span>
            <h3 className="font-sans text-base sm:text-lg font-bold text-foreground">
              Berikan Ulasan Anda
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!isSubmitting) onClose();
            }}
            disabled={isSubmitting}
            className="w-8 h-8 rounded-full border border-border bg-white flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
            aria-label="Tutup form ulasan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Product Snapshot */}
          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-brand-warm/60 border border-border/70">
            <div className="w-12 h-12 rounded-xl bg-white border border-border/60 overflow-hidden shrink-0 flex items-center justify-center">
              {item.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={resolveImageUrl(item.image_url) || item.image_url}
                  alt={item.product_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Package className="w-5 h-5 text-brand-pink/70" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-xs sm:text-sm text-foreground truncate">
                {item.product_name}
              </p>
              {item.variant_name && (
                <span className="inline-block mt-0.5 text-[11px] text-brand-pink bg-pink-50 px-2 py-0.5 rounded border border-pink-200/70">
                  Varian: {item.variant_name}
                </span>
              )}
            </div>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Interactive Star Rating (Optional) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-foreground uppercase tracking-wider">
                Rating Produk{" "}
                <span className="text-muted-foreground font-normal lowercase">
                  (opsional)
                </span>
              </label>
              {rating !== null && (
                <button
                  type="button"
                  onClick={() => setRating(null)}
                  className="text-[11px] text-muted-foreground hover:text-brand-pink underline"
                >
                  Hapus rating
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= activeStar;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(rating === star ? null : star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(null)}
                    className="p-1 rounded-lg transition-transform hover:scale-110 focus:outline-none"
                    aria-label={`Beri ${star} bintang`}
                  >
                    <Star
                      className={`w-7 h-7 transition-colors ${
                        filled
                          ? "fill-amber-400 text-amber-400"
                          : "text-border hover:text-amber-300"
                      }`}
                    />
                  </button>
                );
              })}
              {rating !== null && (
                <span className="ml-2 text-xs font-semibold text-foreground">
                  {rating} / 5
                </span>
              )}
            </div>
          </div>

          {/* Comment (Optional) */}
          <div className="space-y-1.5">
            <label
              htmlFor="review-comment"
              className="block text-xs font-bold text-foreground uppercase tracking-wider"
            >
              Komentar{" "}
              <span className="text-muted-foreground font-normal lowercase">
                (opsional)
              </span>
            </label>
            <textarea
              id="review-comment"
              rows={3}
              maxLength={2000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Bagikan pengalaman Anda tentang kualitas produk ini..."
              className="w-full p-3 rounded-xl border border-border/80 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-pink/50 resize-none"
            />
            <div className="text-right text-[11px] text-muted-foreground">
              {comment.length} / 2000
            </div>
          </div>

          {/* Media Upload (Optional) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-foreground uppercase tracking-wider">
                Foto &amp; Video{" "}
                <span className="text-muted-foreground font-normal lowercase">
                  (opsional, maks. {MAX_FILES} file)
                </span>
              </label>
              <span className="text-[11px] text-muted-foreground font-medium">
                {mediaList.length} / {MAX_FILES}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={mediaList.length >= MAX_FILES || isSubmitting}
                onClick={() => imageInputRef.current?.click()}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-dashed border-brand-pink/50 bg-brand-pink-soft/20 text-brand-pink-dark text-xs font-semibold hover:bg-brand-pink-soft/40 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ImagePlus className="w-4 h-4" />
                <span>Tambah Foto</span>
              </button>

              <button
                type="button"
                disabled={mediaList.length >= MAX_FILES || isSubmitting}
                onClick={() => videoInputRef.current?.click()}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-dashed border-border bg-brand-warm/60 text-foreground text-xs font-semibold hover:border-brand-pink/50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Video className="w-4 h-4 text-brand-pink" />
                <span>Tambah Video</span>
              </button>
            </div>

            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Foto: JPG, PNG, WebP (maks. 5 MB). Video: MP4, WebM (maks. 30 MB, maks. 60 detik).
            </p>

            <input
              ref={imageInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={(e) => {
                handleAddFiles(e.target.files, "image");
                e.target.value = "";
              }}
            />

            <input
              ref={videoInputRef}
              type="file"
              accept="video/mp4,video/webm"
              multiple
              className="hidden"
              onChange={(e) => {
                handleAddFiles(e.target.files, "video");
                e.target.value = "";
              }}
            />

            {/* Media Previews */}
            {mediaList.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pt-1">
                {mediaList.map((m) => (
                  <div
                    key={m.id}
                    className="relative aspect-square rounded-xl overflow-hidden border border-border bg-brand-warm group"
                  >
                    {m.type === "image" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={m.previewUrl}
                        alt="Preview ulasan"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <video
                        src={m.previewUrl}
                        className="w-full h-full object-cover"
                        muted
                        playsInline
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveMedia(m.id)}
                      disabled={isSubmitting}
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-rose-600 transition-colors"
                      aria-label="Hapus media"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="pt-2 border-t border-border/60 flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-full sm:w-auto px-5 py-2.5 rounded-full border border-border text-xs font-semibold text-foreground hover:bg-brand-warm transition-colors disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!hasContent || isSubmitting}
              className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-brand-pink text-white font-semibold text-xs hover:bg-brand-pink-dark transition-colors flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Mengirim Ulasan...</span>
                </>
              ) : (
                <span>Kirim Ulasan</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
