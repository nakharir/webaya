"use client";

import React, { useState, useEffect, useCallback } from "react";
import { getProductReviews } from "@/lib/api/ecommerce";
import type {
  ApiProductReview,
  ApiProductRatingStats,
  PaginationMeta,
} from "@/lib/api/types";
import { resolveImageUrl } from "@/lib/api/helpers";
import {
  Star,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  X,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

interface ProductReviewsSectionProps {
  productSlug: string;
}

const PER_PAGE = 5;

function formatReviewDate(dateStr?: string | null): string {
  if (!dateStr) return "-";
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return dateStr;
  }
}

export default function ProductReviewsSection({
  productSlug,
}: ProductReviewsSectionProps) {
  const [reviews, setReviews] = useState<ApiProductReview[]>([]);
  const [stats, setStats] = useState<ApiProductRatingStats | null>(null);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);

  const fetchReviews = useCallback(
    async (targetPage: number) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await getProductReviews(productSlug, {
          page: targetPage,
          per_page: PER_PAGE,
        });
        setReviews(Array.isArray(res.data) ? res.data : []);
        setStats(res.stats || null);
        setMeta(res.meta || null);
      } catch {
        setError("Gagal memuat ulasan produk. Silakan coba lagi.");
      } finally {
        setIsLoading(false);
      }
    },
    [productSlug]
  );

  useEffect(() => {
    fetchReviews(page);
  }, [fetchReviews, page]);

  const ratedCount = stats?.rated_count ?? 0;
  const totalReviews = stats?.total_reviews ?? 0;
  const averageRating =
    ratedCount > 0 &&
    stats?.average_rating !== null &&
    stats?.average_rating !== undefined &&
    !isNaN(stats.average_rating)
      ? stats.average_rating
      : null;

  const totalPages = meta?.last_page ?? 1;

  return (
    <section
      id="penilaian-ulasan"
      className="border-t border-border/80 pt-10 sm:pt-14 mb-16 sm:mb-24"
    >
      <div className="mb-6 sm:mb-8">
        <span className="text-xs uppercase tracking-wider text-brand-pink font-semibold block mb-1">
          Pengalaman Pelanggan
        </span>
        <h2 className="font-sans text-xl sm:text-2xl font-bold text-foreground">
          Penilaian dan Ulasan
        </h2>
      </div>

      {/* Loading State */}
      {isLoading && reviews.length === 0 && !stats && (
        <div className="bg-brand-warm rounded-2xl border border-border/80 p-8 flex items-center justify-center gap-3 text-xs sm:text-sm text-muted-foreground">
          <RefreshCw className="w-4 h-4 animate-spin text-brand-pink" />
          <span>Memuat penilaian dan ulasan...</span>
        </div>
      )}

      {/* Error State */}
      {!isLoading && error && (
        <div className="bg-white rounded-2xl border border-border/80 p-6 sm:p-8 text-center space-y-3">
          <AlertCircle className="w-7 h-7 text-rose-500 mx-auto" />
          <p className="text-xs sm:text-sm text-muted-foreground">{error}</p>
          <button
            type="button"
            onClick={() => fetchReviews(page)}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-brand-pink text-white text-xs font-semibold hover:bg-brand-pink-dark transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Coba Lagi</span>
          </button>
        </div>
      )}

      {/* Content */}
      {!error && (stats !== null || !isLoading) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Rating Summary Card */}
          <div className="lg:col-span-4 bg-brand-warm rounded-2xl border border-border/80 p-5 sm:p-6 space-y-5">
            {averageRating !== null && ratedCount > 0 ? (
              <div className="flex items-center gap-4">
                <div className="text-center">
                  <div className="text-3xl sm:text-4xl font-extrabold text-foreground leading-none">
                    {averageRating.toFixed(1)}
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-1">
                    dari 5.0
                  </div>
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= Math.round(averageRating)
                            ? "fill-amber-400 text-amber-400"
                            : "text-border"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-foreground font-semibold">
                    {ratedCount} penilaian bintang
                  </p>
                  {totalReviews !== ratedCount && (
                    <p className="text-[11px] text-muted-foreground">
                      Total {totalReviews} ulasan pelanggan
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Star className="w-5 h-5 text-border" />
                  <span className="text-sm font-semibold text-foreground">
                    Belum memiliki penilaian
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {totalReviews > 0
                    ? `Terdapat ${totalReviews} ulasan tanpa rating bintang.`
                    : "Belum ada rating bintang untuk produk ini."}
                </p>
              </div>
            )}

            {/* Star Distribution 5 -> 1 */}
            <div className="space-y-2 pt-3 border-t border-border/60">
              {([5, 4, 3, 2, 1] as const).map((starKey) => {
                const count =
                  stats?.distribution?.[String(starKey) as "5" | "4" | "3" | "2" | "1"] ?? 0;
                const percentage =
                  ratedCount > 0 ? Math.round((count / ratedCount) * 100) : 0;

                return (
                  <div key={starKey} className="flex items-center gap-2.5 text-xs">
                    <div className="flex items-center gap-1 w-10 shrink-0 font-medium text-foreground">
                      <span>{starKey}</span>
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    </div>
                    <div className="flex-1 h-2 rounded-full bg-white border border-border/60 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-400 transition-all duration-300"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-[11px] text-muted-foreground tabular-nums">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Review List */}
          <div className="lg:col-span-8 space-y-4">
            {reviews.length === 0 && !isLoading ? (
              <div className="bg-white rounded-2xl border border-border/80 p-8 sm:p-10 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-brand-pink-soft text-brand-pink-dark flex items-center justify-center mx-auto">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <h3 className="font-sans text-base font-bold text-foreground">
                  Belum Ada Ulasan
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
                  Produk ini belum memiliki ulasan dari pelanggan. Jadilah yang pertama berbagi pengalaman setelah menerima pesanan Anda.
                </p>
              </div>
            ) : (
              <>
                <div className={`space-y-4 ${isLoading ? "opacity-60 pointer-events-none" : ""}`}>
                  {reviews.map((review) => {
                    const mediaItems = review.media || [];
                    return (
                      <article
                        key={review.id}
                        className="bg-white rounded-2xl border border-border/80 p-5 sm:p-6 space-y-3 shadow-2xs"
                      >
                        {/* Header: Customer Name, Date, Rating */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-sm text-foreground">
                                {review.customer_name}
                              </span>
                              {review.variant_name && (
                                <span className="text-[11px] px-2 py-0.5 rounded-full bg-brand-warm border border-border/80 text-muted-foreground">
                                  Varian: {review.variant_name}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-muted-foreground block mt-0.5">
                              {formatReviewDate(review.created_at)}
                            </span>
                          </div>

                          {/* Only render stars when rating is provided (never render 0 stars) */}
                          {review.rating !== null && review.rating > 0 && (
                            <div
                              className="flex items-center gap-0.5"
                              aria-label={`Rating ${review.rating} dari 5`}
                            >
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  className={`w-4 h-4 ${
                                    star <= review.rating!
                                      ? "fill-amber-400 text-amber-400"
                                      : "text-border"
                                  }`}
                                />
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Comment */}
                        {review.comment && (
                          <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed whitespace-pre-line">
                            {review.comment}
                          </p>
                        )}

                        {/* Media Grid */}
                        {mediaItems.length > 0 && (
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 pt-1">
                            {mediaItems.map((media) => {
                              const mediaUrl =
                                resolveImageUrl(media.url || media.file_path) ||
                                media.url;

                              if (media.media_type === "video") {
                                return (
                                  <div
                                    key={media.id}
                                    className="col-span-2 sm:col-span-2 rounded-xl overflow-hidden border border-border bg-black aspect-video"
                                  >
                                    <video
                                      src={mediaUrl}
                                      controls
                                      preload="metadata"
                                      className="w-full h-full object-contain"
                                    />
                                  </div>
                                );
                              }

                              return (
                                <button
                                  key={media.id}
                                  type="button"
                                  onClick={() => setLightboxImageUrl(mediaUrl)}
                                  className="aspect-square rounded-xl overflow-hidden border border-border bg-brand-warm hover:opacity-90 transition-opacity focus:outline-none focus:ring-2 focus:ring-brand-pink"
                                  aria-label="Perbesar foto ulasan"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={mediaUrl}
                                    alt="Foto ulasan pelanggan"
                                    className="w-full h-full object-cover"
                                  />
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-3 border-t border-border/60 text-xs text-muted-foreground">
                    <span>
                      Halaman <strong className="text-foreground">{page}</strong> dari{" "}
                      <strong className="text-foreground">{totalPages}</strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={page <= 1 || isLoading}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-border bg-white text-xs font-semibold text-foreground hover:bg-brand-warm transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>Sebelumnya</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        disabled={page >= totalPages || isLoading}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-border bg-white text-xs font-semibold text-foreground hover:bg-brand-warm transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <span>Selanjutnya</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Lightbox Modal for Review Photos */}
      {lightboxImageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxImageUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImageUrl(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
            aria-label="Tutup pratinjau foto"
          >
            <X className="w-5 h-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxImageUrl}
            alt="Foto ulasan pelanggan"
            className="max-w-full max-h-[88vh] rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
}
