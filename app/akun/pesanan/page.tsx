"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TransferProofUpload } from "@/components/krezoema/TransferProofUpload";
import ReviewFormModal from "@/components/krezoema/ReviewFormModal";
import { useAuth } from "@/context/AuthContext";
import { getCustomerOrders, cancelCustomerOrder } from "@/lib/api/ecommerce";
import type { ApiOrder, ApiOrderItem, ApiProductReview, OrderStatus } from "@/lib/api/types";
import { formatRupiah, resolveImageUrl } from "@/lib/api/helpers";
import {
  Package,
  Clock,
  CheckCircle2,
  Truck,
  XCircle,
  Eye,
  X,
  AlertCircle,
  Calendar,
  MapPin,
  RefreshCw,
  ShoppingBag,
  ArrowRight,
  LogOut,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Building2,
  Copy,
  Check,
  Loader2,
  UploadCloud,
  Star,
} from "lucide-react";

// Payment status configuration
const PAYMENT_STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; text: string; border: string }
> = {
  unpaid: {
    label: "Belum Dibayar",
    bg: "bg-amber-50",
    text: "text-amber-800",
    border: "border-amber-200/80",
  },
  waiting_verification: {
    label: "Menunggu Verifikasi",
    bg: "bg-blue-50",
    text: "text-blue-800",
    border: "border-blue-200/80",
  },
  paid: {
    label: "Sudah Dibayar",
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    border: "border-emerald-200/80",
  },
  rejected: {
    label: "Ditolak",
    bg: "bg-rose-50",
    text: "text-rose-800",
    border: "border-rose-200/80",
  },
};

// Status configuration matching KREZOEMA craft modern aesthetic
const STATUS_CONFIG: Record<
  OrderStatus,
  {
    label: string;
    bg: string;
    text: string;
    border: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  pending: {
    label: "Menunggu",
    bg: "bg-amber-50",
    text: "text-amber-800",
    border: "border-amber-200/80",
    icon: Clock,
  },
  confirmed: {
    label: "Dikonfirmasi",
    bg: "bg-blue-50",
    text: "text-blue-800",
    border: "border-blue-200/80",
    icon: CheckCircle2,
  },
  processing: {
    label: "Diproses",
    bg: "bg-indigo-50",
    text: "text-indigo-800",
    border: "border-indigo-200/80",
    icon: Package,
  },
  shipped: {
    label: "Dikirim",
    bg: "bg-cyan-50",
    text: "text-cyan-800",
    border: "border-cyan-200/80",
    icon: Truck,
  },
  completed: {
    label: "Selesai",
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    border: "border-emerald-200/80",
    icon: CheckCircle2,
  },
  cancelled: {
    label: "Dibatalkan",
    bg: "bg-rose-50",
    text: "text-rose-800",
    border: "border-rose-200/80",
    icon: XCircle,
  },
};

const TIMELINE_STEPS: { key: OrderStatus; label: string }[] = [
  { key: "pending", label: "Menunggu" },
  { key: "confirmed", label: "Dikonfirmasi" },
  { key: "processing", label: "Diproses" },
  { key: "shipped", label: "Dikirim" },
  { key: "completed", label: "Selesai" },
];

export const CUSTOMER_CANCEL_REASONS = [
  "Ingin mengubah pesanan",
  "Salah memilih produk",
  "Salah memasukkan alamat",
  "Ingin mengubah metode pembayaran",
  "Pesanan tidak lagi diperlukan",
  "Alasan lainnya",
];

function OrderTimeline({
  status,
  cancelledAt,
  cancelledBy,
  cancellationReason,
  cancellationNotes,
}: {
  status: OrderStatus;
  cancelledAt?: string | null;
  cancelledBy?: string | null;
  cancellationReason?: string | null;
  cancellationNotes?: string | null;
}) {
  if (status === "cancelled") {
    const cancelledByLabel =
      cancelledBy === "customer"
        ? "Pelanggan"
        : cancelledBy === "admin"
        ? "Admin KREZOEMA"
        : cancelledBy || "Pelanggan / Admin";

    return (
      <div className="p-4 sm:p-5 rounded-2xl bg-rose-50/80 border border-rose-200/90 space-y-2">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 mt-0.5">
            <XCircle className="w-5 h-5 stroke-[2]" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-rose-900 tracking-wide uppercase">
                  Pesanan Dibatalkan
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-200 text-rose-800 font-semibold">
                  Cancelled
                </span>
              </div>
              {cancelledAt && (
                <span className="text-[11px] text-rose-800 font-medium">
                  {formatOrderDate(cancelledAt)}
                </span>
              )}
            </div>

            <p className="text-xs text-rose-700 mt-1 leading-relaxed">
              Pesanan ini telah dibatalkan dan proses pemesanan tidak dilanjutkan.
            </p>

            <div className="mt-2.5 pt-2.5 border-t border-rose-200/80 text-xs space-y-1">
              <div>
                <span className="text-rose-900 font-semibold">Dibatalkan oleh: </span>
                <span className="inline-block px-2 py-0.5 rounded-md bg-white text-rose-800 font-medium border border-rose-200 text-[11px]">
                  {cancelledByLabel}
                </span>
              </div>
              {cancellationReason && (
                <div>
                  <span className="text-rose-900 font-semibold">Alasan pembatalan: </span>
                  <span className="text-rose-800">{cancellationReason}</span>
                </div>
              )}
              {cancellationNotes && (
                <div>
                  <span className="text-rose-900 font-semibold">Keterangan: </span>
                  <span className="text-rose-800 italic">{cancellationNotes}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const currentIndex = TIMELINE_STEPS.findIndex((step) => step.key === status);
  const activeIndex = currentIndex === -1 ? 0 : currentIndex;

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-white border border-border/80 space-y-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-foreground uppercase tracking-wider text-[11px]">
          Status Pesanan
        </span>
        <span className="text-muted-foreground text-[11px]">
          Langkah {activeIndex + 1} dari {TIMELINE_STEPS.length}
        </span>
      </div>

      {/* Responsive Horizontal Stepper */}
      <div className="pt-1 pb-1">
        <div className="grid grid-cols-5 items-start relative">
          {TIMELINE_STEPS.map((step, idx) => {
            const isCompleted = idx < activeIndex;
            const isCurrent = idx === activeIndex;

            return (
              <div
                key={step.key}
                className="flex flex-col items-center text-center relative group"
              >
                {/* Connecting Line Left */}
                {idx > 0 && (
                  <div
                    className={`absolute top-3.5 right-1/2 left-[-50%] h-[2px] -translate-y-1/2 z-0 transition-colors ${
                      idx <= activeIndex ? "bg-brand-pink" : "bg-border/80"
                    }`}
                  />
                )}

                {/* Step Node */}
                <div
                  className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    isCurrent
                      ? "bg-brand-pink text-white ring-4 ring-brand-pink/20 shadow-xs"
                      : isCompleted
                      ? "bg-brand-pink text-white"
                      : "bg-brand-warm border border-border text-muted-foreground"
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
                  ) : (
                    <span className="text-[11px]">{idx + 1}</span>
                  )}
                </div>

                {/* Step Label */}
                <div className="mt-2 px-0.5">
                  <span
                    className={`block text-[10px] sm:text-xs leading-tight transition-colors ${
                      isCurrent
                        ? "font-bold text-brand-pink-dark"
                        : isCompleted
                        ? "font-semibold text-foreground"
                        : "font-normal text-muted-foreground"
                    }`}
                  >
                    {step.label}
                  </span>
                  {isCurrent && (
                    <span className="inline-block mt-0.5 text-[9px] font-semibold text-brand-pink uppercase tracking-wider">
                      Saat ini
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function formatOrderDate(dateStr?: string | null): string {
  if (!dateStr) return "-";
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date).replace(" pukul", ",");
  } catch {
    return dateStr;
  }
}

function formatEtdDisplay(etd?: string | null): string {
  if (!etd || etd.trim() === "" || etd.toLowerCase() === "null") {
    return "Belum tersedia";
  }
  const clean = etd.trim();
  if (/hari/i.test(clean)) {
    return clean;
  }
  return `${clean} hari`;
}

const ITEMS_PER_PAGE = 10;

export default function PesananPage() {
  const router = useRouter();
  const { customer, isLoggedIn, isHydrated, isLoading, logout } = useAuth();

  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<ApiOrder | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isAccountCopied, setIsAccountCopied] = useState(false);
  const [isTotalCopied, setIsTotalCopied] = useState(false);
  const [isTrackingCopied, setIsTrackingCopied] = useState(false);

  // Cancellation State
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelNotes, setCancelNotes] = useState("");
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelSuccessMsg, setCancelSuccessMsg] = useState<string | null>(null);

  // Review State
  const [reviewTargetItem, setReviewTargetItem] = useState<ApiOrderItem | null>(null);
  const [reviewSuccessMsg, setReviewSuccessMsg] = useState<string | null>(null);

  const handleReviewSuccess = (createdReview: ApiProductReview) => {
    const updateOrderItems = (order: ApiOrder): ApiOrder => {
      if (!order.items) return order;
      return {
        ...order,
        items: order.items.map((it) =>
          it.id === createdReview.order_item_id
            ? { ...it, is_reviewed: true, review: createdReview }
            : it
        ),
      };
    };

    setSelectedOrder((prev) => (prev ? updateOrderItems(prev) : prev));
    setOrders((prev) => prev.map((o) => updateOrderItems(o)));
    setReviewTargetItem(null);
    setReviewSuccessMsg("Terima kasih! Ulasan Anda berhasil dikirim.");
    setTimeout(() => setReviewSuccessMsg(null), 5000);
  };

  const handleCancelOrderSubmit = async () => {
    if (!selectedOrder) return;
    setCancelError(null);

    if (!cancelReason) {
      setCancelError("Silakan pilih alasan pembatalan pesanan.");
      return;
    }

    if (cancelReason === "Alasan lainnya" && !cancelNotes.trim()) {
      setCancelError("Keterangan wajib diisi jika memilih opsi 'Alasan lainnya'.");
      return;
    }

    setIsCancelling(true);
    try {
      const updated = await cancelCustomerOrder(selectedOrder.id, {
        reason: cancelReason,
        notes: cancelNotes.trim() || undefined,
      });

      setSelectedOrder(updated);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setShowCancelDialog(false);
      setCancelSuccessMsg("Pesanan berhasil dibatalkan.");
      setTimeout(() => setCancelSuccessMsg(null), 5000);
    } catch (err: any) {
      setCancelError(
        err?.response?.data?.message ||
          "Gagal membatalkan pesanan. Silakan periksa kembali atau hubungi Admin."
      );
    } finally {
      setIsCancelling(false);
    }
  };

  const handleCopyAccount = (accNo: string) => {
    navigator.clipboard.writeText(accNo);
    setIsAccountCopied(true);
    setTimeout(() => setIsAccountCopied(false), 2000);
  };

  const handleCopyTotal = (amount: number) => {
    navigator.clipboard.writeText(String(amount));
    setIsTotalCopied(true);
    setTimeout(() => setIsTotalCopied(false), 2000);
  };

  const handleCopyTracking = (tracking: string) => {
    navigator.clipboard.writeText(tracking);
    setIsTrackingCopied(true);
    setTimeout(() => setIsTrackingCopied(false), 2000);
  };

  // Fetch orders from existing endpoint GET /api/ecommerce/orders
  const fetchOrders = useCallback(async () => {
    setIsLoadingOrders(true);
    setOrderError(null);
    try {
      const data = await getCustomerOrders();
      setOrders(Array.isArray(data) ? data : []);
      setCurrentPage(1);
    } catch (err: any) {
      if (err?.response?.status === 401) {
        setOrderError("Sesi Anda telah berakhir. Silakan masuk kembali.");
      } else {
        setOrderError(
          err?.response?.data?.message ||
            "Gagal memuat daftar pesanan. Pastikan koneksi stabil dan coba lagi."
        );
      }
    } finally {
      setIsLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    if (isHydrated && isLoggedIn) {
      fetchOrders();
    } else if (isHydrated && !isLoggedIn) {
      setIsLoadingOrders(false);
    }
  }, [isHydrated, isLoggedIn, fetchOrders]);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      router.push("/login");
    }
  };

  // Pagination calculation
  const totalPages = Math.ceil(orders.length / ITEMS_PER_PAGE) || 1;
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return orders.slice(start, start + ITEMS_PER_PAGE);
  }, [orders, currentPage]);

  // Loading skeleton while restoring auth session
  if (!isHydrated || isLoading) {
    return (
      <div className="flex-1 flex flex-col bg-brand-warm text-foreground">
        <main className="flex-1 flex items-center justify-center py-20 text-muted-foreground text-sm">
          <div className="flex items-center gap-3">
            <RefreshCw className="w-5 h-5 animate-spin text-brand-pink" />
            <span>Memuat data akun Anda...</span>
          </div>
        </main>
      </div>
    );
  }

  // Auth Protection: Not Logged In View
  if (!isLoggedIn) {
    return (
      <div className="flex-1 flex flex-col bg-brand-warm text-foreground antialiased selection:bg-brand-pink-soft selection:text-brand-pink-dark">
        <main className="flex-1 flex items-center justify-center py-16 px-4 sm:px-6">
          <div className="max-w-md w-full bg-white rounded-3xl border border-border/80 p-8 sm:p-10 text-center shadow-sm">
            <div className="w-14 h-14 rounded-full bg-brand-pink-soft text-brand-pink-dark flex items-center justify-center mx-auto mb-4">
              <Package className="w-7 h-7 stroke-[1.8]" />
            </div>
            <h1 className="font-sans text-xl sm:text-2xl font-bold text-foreground mb-2">
              Masuk ke Akun Anda
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mb-6 leading-relaxed">
              Silakan masuk terlebih dahulu untuk melihat riwayat pesanan Anda di KREZOEMA.
            </p>
            <div className="flex flex-col gap-3">
              <Link
                href="/login?redirect=/akun/pesanan"
                className="w-full py-3 px-6 rounded-full bg-brand-pink text-white font-semibold text-xs sm:text-sm hover:bg-brand-pink-dark transition-colors shadow-sm text-center"
              >
                Masuk ke Akun
              </Link>
              <Link
                href="/register?redirect=/akun/pesanan"
                className="w-full py-3 px-6 rounded-full border border-border text-foreground font-semibold text-xs sm:text-sm hover:bg-brand-warm transition-colors text-center"
              >
                Daftar Akun Baru
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-brand-warm text-foreground antialiased selection:bg-brand-pink-soft selection:text-brand-pink-dark">
      <main className="flex-1 py-8 sm:py-12 lg:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header & Account Greeting */}
          <div className="mb-8 pb-6 border-b border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs uppercase tracking-wider text-brand-pink font-semibold block mb-1">
                KREZOEMA · PESANAN SAYA
              </span>
              <h1 className="font-sans text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground tracking-tight">
                Riwayat Pesanan
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                Pantau status dan detail pesanan Anda di KREZOEMA.
              </p>
            </div>

            {/* Quick Actions & Logout */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border bg-white text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{isLoggingOut ? "Keluar..." : "Keluar"}</span>
              </button>
            </div>
          </div>

          {/* Section Navigation Tabs (Consistent with /akun) */}
          <div className="flex items-center gap-2 mb-8 border-b border-border/60 pb-3">
            <Link
              href="/akun"
              className="px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all text-muted-foreground hover:text-foreground hover:bg-white"
            >
              Profil &amp; Alamat
            </Link>
            <Link
              href="/akun/pesanan"
              className="px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all bg-brand-pink text-white shadow-sm"
            >
              Pesanan Saya
            </Link>
          </div>

          {/* Loading State */}
          {isLoadingOrders && (
            <div className="space-y-4">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-3xl border border-border/80 p-6 sm:p-7 shadow-sm animate-pulse"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
                    <div className="space-y-2">
                      <div className="h-5 w-48 bg-muted rounded-md" />
                      <div className="h-4 w-32 bg-muted/60 rounded-md" />
                    </div>
                    <div className="h-7 w-24 bg-muted rounded-full" />
                  </div>
                  <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="h-4 w-28 bg-muted/60 rounded-md" />
                      <div className="h-6 w-36 bg-muted rounded-md" />
                    </div>
                    <div className="h-9 w-28 bg-muted rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Error State */}
          {!isLoadingOrders && orderError && (
            <div className="bg-white rounded-3xl border border-border/80 p-8 sm:p-12 text-center shadow-sm">
              <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-7 h-7 stroke-[1.8]" />
              </div>
              <h2 className="font-sans text-xl font-bold text-foreground mb-2">
                Gagal Memuat Pesanan
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed mb-6">
                {orderError}
              </p>
              <button
                type="button"
                onClick={fetchOrders}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-brand-pink text-white font-semibold text-xs sm:text-sm hover:bg-brand-pink-dark transition-colors shadow-sm"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Coba Lagi</span>
              </button>
            </div>
          )}

          {/* Empty State */}
          {!isLoadingOrders && !orderError && orders.length === 0 && (
            <div className="bg-white rounded-3xl border border-border/80 p-8 sm:p-12 text-center shadow-sm">
              <div className="w-14 h-14 rounded-full bg-brand-pink-soft text-brand-pink-dark flex items-center justify-center mx-auto mb-4">
                <ShoppingBag className="w-7 h-7 stroke-[1.8]" />
              </div>
              <h2 className="font-sans text-xl font-bold text-foreground mb-2">
                Belum Ada Pesanan
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed mb-6">
                Anda belum memiliki riwayat pesanan. Temukan ragam produk kerajinan tangan modern kami dan lakukan pemesanan pertamamu.
              </p>
              <Link
                href="/koleksi"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-brand-pink text-white font-semibold text-xs sm:text-sm hover:bg-brand-pink-dark transition-colors shadow-sm"
              >
                <span>Jelajahi Koleksi</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}

          {/* Orders List View */}
          {!isLoadingOrders && !orderError && orders.length > 0 && (
            <div className="space-y-6">
              {reviewSuccessMsg && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs sm:text-sm flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-medium">{reviewSuccessMsg}</span>
                </div>
              )}
              <div className="space-y-4">
                {paginatedOrders.map((order) => {
                  const statusCfg =
                    STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
                  const StatusIcon = statusCfg.icon;
                  const totalItems =
                    order.items?.reduce(
                      (acc, it) => acc + (it.quantity || 1),
                      0
                    ) ?? 0;

                  return (
                    <div
                      key={order.id}
                      className="bg-white rounded-3xl border border-border/80 p-5 sm:p-7 shadow-xs hover:border-brand-pink/40 transition-colors"
                    >
                      {/* Top Row: Order Number, Date, Status */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border/60">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-sans font-bold text-sm sm:text-base text-foreground tracking-tight">
                              {order.order_number}
                            </span>
                            <span className="text-xs text-muted-foreground">·</span>
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-muted-foreground/80" />
                              {formatOrderDate(order.created_at)}
                            </span>
                          </div>
                        </div>

                        {/* Status Badges */}
                        <div className="self-start sm:self-auto flex items-center gap-2 flex-wrap">
                          {order.tracking_number && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-pink-50 text-brand-pink border border-pink-200">
                              <Truck className="w-3 h-3" />
                              Resi: {order.tracking_number}
                            </span>
                          )}
                          {order.payment_status && (
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                                PAYMENT_STATUS_CONFIG[order.payment_status]?.bg || "bg-gray-50"
                              } ${
                                PAYMENT_STATUS_CONFIG[order.payment_status]?.text || "text-gray-700"
                              } ${
                                PAYMENT_STATUS_CONFIG[order.payment_status]?.border || "border-gray-200"
                              }`}
                            >
                              {PAYMENT_STATUS_CONFIG[order.payment_status]?.label || order.payment_status}
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
                          >
                            <StatusIcon className="w-3.5 h-3.5" />
                            {statusCfg.label}
                          </span>
                        </div>
                      </div>

                      {order.status === "cancelled" && order.cancellation_reason && (
                        <div className="mt-2.5 text-xs text-rose-700 bg-rose-50/70 border border-rose-200/60 rounded-xl px-3 py-1.5 flex items-center gap-1.5">
                          <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          <span>Alasan pembatalan: <strong>{order.cancellation_reason}</strong></span>
                        </div>
                      )}

                      {/* Middle & Bottom Row: Summary & Action */}
                      <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm flex-wrap">
                          <div>
                            <span className="text-muted-foreground block text-[11px] mb-0.5">
                              Jumlah Item
                            </span>
                            <span className="font-medium text-foreground">
                              {totalItems} item
                              {order.items && order.items.length > 0 && (
                                <span className="text-muted-foreground text-xs ml-1">
                                  ({order.items.length} jenis)
                                </span>
                              )}
                            </span>
                          </div>

                          <div className="border-l border-border/60 pl-4 sm:pl-6">
                            <span className="text-muted-foreground block text-[11px] mb-0.5">
                              Pengiriman
                            </span>
                            <span className="font-semibold text-foreground uppercase block text-xs">
                              {order.shipping_courier || order.shipping_method}
                              {order.shipping_service ? ` (${order.shipping_service})` : ''}
                            </span>
                            <span className="text-[11px] text-muted-foreground block">
                              Estimasi tiba: <span className="text-foreground font-medium">{formatEtdDisplay(order.shipping_etd)}</span>
                            </span>
                          </div>

                          <div className="border-l border-border/60 pl-4 sm:pl-6">
                            <span className="text-muted-foreground block text-[11px] mb-0.5">
                              Total Pesanan
                            </span>
                            <span className="font-bold text-foreground text-sm sm:text-base">
                              {formatRupiah(order.total)}
                            </span>
                          </div>
                        </div>

                        {/* Action Buttons: Upload Bukti / Beri Ulasan & Lihat Detail */}
                        <div className="pt-2 sm:pt-0 flex items-center gap-2 flex-wrap">
                          {order.status !== "completed" ? (
                            order.payment_status !== "paid" &&
                            order.status !== "cancelled" && (
                              <button
                                type="button"
                                onClick={() => setSelectedOrder(order)}
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-brand-pink text-white text-xs sm:text-sm font-semibold hover:bg-brand-pink-dark transition-colors shadow-2xs cursor-pointer"
                              >
                                <UploadCloud className="w-3.5 h-3.5" />
                                <span>
                                  {order.transfer_proof_url
                                    ? "Ganti Bukti"
                                    : "Upload Bukti"}
                                </span>
                              </button>
                            )
                          ) : (
                            order.items &&
                            order.items.length === 1 &&
                            (() => {
                              const singleItem = order.items[0];
                              if (singleItem.is_reviewed || singleItem.review) {
                                return (
                                  <span className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-xs sm:text-sm font-semibold">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Sudah Diulas</span>
                                  </span>
                                );
                              }
                              if (singleItem.product_id) {
                                return (
                                  <button
                                    type="button"
                                    onClick={() => setReviewTargetItem(singleItem)}
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-brand-pink text-white text-xs sm:text-sm font-semibold hover:bg-brand-pink-dark transition-colors shadow-2xs cursor-pointer"
                                  >
                                    <Star className="w-3.5 h-3.5 fill-white" />
                                    <span>Beri Ulasan</span>
                                  </button>
                                );
                              }
                              return null;
                            })()
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full border border-border bg-white text-xs sm:text-sm font-semibold text-foreground hover:bg-brand-warm hover:border-brand-pink/40 hover:text-brand-pink transition-colors shadow-2xs"
                          >
                            <Eye className="w-3.5 h-3.5 text-muted-foreground" />
                            <span>Lihat Detail</span>
                          </button>
                        </div>
                      </div>

                      {order.status === "completed" &&
                        order.items &&
                        order.items.length > 1 && (
                          <div className="mt-4 pt-3.5 border-t border-border/60 space-y-2">
                            {order.items.map((item) => (
                              <div
                                key={item.id}
                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm"
                              >
                                <div className="min-w-0 flex items-center gap-2 flex-wrap">
                                  <span className="font-medium text-foreground truncate">
                                    {item.product_name}
                                  </span>
                                  {item.variant_name && (
                                    <span className="inline-block text-[11px] font-medium text-brand-pink bg-pink-50 px-1.5 py-0.5 rounded border border-pink-200/60">
                                      {item.variant_name}
                                    </span>
                                  )}
                                </div>
                                <div className="shrink-0">
                                  {item.is_reviewed || item.review ? (
                                    <span className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-xs font-semibold">
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>Sudah Diulas</span>
                                    </span>
                                  ) : item.product_id ? (
                                    <button
                                      type="button"
                                      onClick={() => setReviewTargetItem(item)}
                                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-pink text-white text-xs font-semibold hover:bg-brand-pink-dark transition-colors shadow-2xs cursor-pointer"
                                    >
                                      <Star className="w-3.5 h-3.5 fill-white" />
                                      <span>Beri Ulasan</span>
                                    </button>
                                  ) : null}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                    </div>
                  );
                })}
              </div>

              {/* Pagination (Responsive) */}
              {totalPages > 1 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-border/60 text-xs sm:text-sm text-muted-foreground">
                  <div>
                    Menampilkan{" "}
                    <span className="font-medium text-foreground">
                      {(currentPage - 1) * ITEMS_PER_PAGE + 1}
                    </span>{" "}
                    -{" "}
                    <span className="font-medium text-foreground">
                      {Math.min(currentPage * ITEMS_PER_PAGE, orders.length)}
                    </span>{" "}
                    dari{" "}
                    <span className="font-medium text-foreground">
                      {orders.length}
                    </span>{" "}
                    pesanan
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-border bg-white text-xs font-semibold text-foreground hover:bg-brand-warm transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Sebelumnya</span>
                    </button>

                    <span className="px-2 text-xs font-medium text-foreground">
                      {currentPage} / {totalPages}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                      }
                      disabled={currentPage === totalPages}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-border bg-white text-xs font-semibold text-foreground hover:bg-brand-warm transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <span>Selanjutnya</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* DETAIL MODAL: LIHAT DETAIL */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="bg-white rounded-3xl border border-border max-w-2xl w-full max-h-[90vh] flex flex-col shadow-xl animate-in fade-in zoom-in-95 duration-150 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 sm:p-6 border-b border-border/60">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-brand-pink font-semibold block mb-0.5">
                  Rincian Pesanan
                </span>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="font-sans text-base sm:text-lg font-bold text-foreground">
                    {selectedOrder.order_number}
                  </h3>
                  {(() => {
                    const statusCfg =
                      STATUS_CONFIG[selectedOrder.status] ||
                      STATUS_CONFIG.pending;
                    const StatusIcon = statusCfg.icon;
                    return (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {selectedOrder.payment_status && (
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                              PAYMENT_STATUS_CONFIG[selectedOrder.payment_status]?.bg || "bg-gray-50"
                            } ${
                              PAYMENT_STATUS_CONFIG[selectedOrder.payment_status]?.text || "text-gray-700"
                            } ${
                              PAYMENT_STATUS_CONFIG[selectedOrder.payment_status]?.border || "border-gray-200"
                            }`}
                          >
                            {PAYMENT_STATUS_CONFIG[selectedOrder.payment_status]?.label || selectedOrder.payment_status}
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          {statusCfg.label}
                        </span>
                      </div>
                    );
                  })()}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-8 h-8 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-brand-warm transition-colors"
                aria-label="Tutup Detail"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body (Scrollable) */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
              {/* Meta Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-brand-warm border border-border/80 text-xs">
                <div>
                  <span className="text-muted-foreground block text-[11px]">
                    Tanggal Pemesanan
                  </span>
                  <span className="font-semibold text-foreground">
                    {formatOrderDate(selectedOrder.created_at)}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[11px]">
                    Metode Pengiriman
                  </span>
                  <span className="font-semibold text-foreground uppercase">
                    {selectedOrder.shipping_method || "Reguler"}
                  </span>
                </div>
              </div>

              {/* Cancellation Success Message */}
              {cancelSuccessMsg && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-medium">{cancelSuccessMsg}</span>
                </div>
              )}

              {/* Review Success Message */}
              {reviewSuccessMsg && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-medium">{reviewSuccessMsg}</span>
                </div>
              )}

              {/* Status Timeline */}
              <OrderTimeline
                status={selectedOrder.status}
                cancelledAt={selectedOrder.cancelled_at}
                cancelledBy={selectedOrder.cancelled_by}
                cancellationReason={selectedOrder.cancellation_reason}
                cancellationNotes={selectedOrder.cancellation_notes}
              />

              {/* Manual Bank Transfer Payment Box */}
              {selectedOrder.status !== "cancelled" && (
                <div className="p-4 sm:p-5 rounded-2xl bg-white border border-brand-pink/30 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-border/60 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-xl bg-brand-pink-soft/60 text-brand-pink flex items-center justify-center">
                        <Building2 className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h4 className="text-xs uppercase tracking-wider font-bold text-foreground">
                          Pembayaran Transfer Bank
                        </h4>
                        <span className="text-[11px] text-muted-foreground">
                          Rekening Resmi KREZOEMA
                        </span>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        PAYMENT_STATUS_CONFIG[selectedOrder.payment_status]?.bg || "bg-gray-50"
                      } ${
                        PAYMENT_STATUS_CONFIG[selectedOrder.payment_status]?.text || "text-gray-700"
                      } ${
                        PAYMENT_STATUS_CONFIG[selectedOrder.payment_status]?.border || "border-gray-200"
                      }`}
                    >
                      {PAYMENT_STATUS_CONFIG[selectedOrder.payment_status]?.label || selectedOrder.payment_status}
                    </span>
                  </div>

                  {/* Bank Account Details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-brand-warm rounded-xl p-3.5 border border-border/60 text-xs">
                    <div>
                      <span className="text-muted-foreground block text-[11px]">Bank Tujuan</span>
                      <span className="font-bold text-foreground">
                        {selectedOrder.payment_details?.bank_name || "BCA"}
                      </span>
                    </div>

                    <div>
                      <span className="text-muted-foreground block text-[11px]">Nama Pemilik Rekening</span>
                      <span className="font-semibold text-foreground">
                        {selectedOrder.payment_details?.account_holder || "KREZOEMA CRAFT"}
                      </span>
                    </div>

                    <div className="sm:col-span-2 flex items-center justify-between border-t border-border/40 pt-2">
                      <div>
                        <span className="text-muted-foreground block text-[11px]">Nomor Rekening</span>
                        <span className="font-mono text-sm font-bold text-foreground">
                          {selectedOrder.payment_details?.account_number || "8290123456"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyAccount(
                            selectedOrder.payment_details?.account_number || "8290123456"
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white hover:bg-brand-pink-soft text-foreground border border-border transition-colors"
                      >
                        {isAccountCopied ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-600 font-semibold">Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 text-muted-foreground" />
                            <span>Salin</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="sm:col-span-2 flex items-center justify-between border-t border-border/40 pt-2">
                      <div>
                        <span className="text-muted-foreground block text-[11px]">Total Tagihan</span>
                        <span className="font-mono text-sm font-extrabold text-brand-pink-dark">
                          {formatRupiah(selectedOrder.total)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyTotal(selectedOrder.total)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white hover:bg-brand-pink-soft text-brand-pink-dark border border-brand-pink/30 transition-colors"
                      >
                        {isTotalCopied ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-600 font-semibold">Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Salin Nominal</span>
                          </>
                        )}
                      </button>
                    </div>

                    {selectedOrder.payment_details?.expires_at && (
                      <div className="sm:col-span-2 flex items-center gap-1.5 text-[11px] text-amber-800 bg-amber-50/80 border border-amber-200/60 rounded-lg px-2.5 py-1.5">
                        <Clock className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                        <span>
                          Batas Waktu:{" "}
                          <strong>{formatOrderDate(selectedOrder.payment_details.expires_at)}</strong>
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Transfer Proof Upload Component */}
              {selectedOrder.status !== "cancelled" && (
                <TransferProofUpload
                  order={selectedOrder}
                  onUploaded={(updated) => {
                    setSelectedOrder(updated);
                    setOrders((prev) =>
                      prev.map((o) => (o.id === updated.id ? updated : o))
                    );
                  }}
                />
              )}

              {/* Shipping Address Section */}
              <div>
                <h4 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-brand-pink" />
                  <span>Alamat Pengiriman</span>
                </h4>
                <div className="p-4 rounded-2xl bg-white border border-border/80 text-xs sm:text-sm space-y-1">
                  <div className="font-semibold text-foreground">
                    {selectedOrder.shipping_name ||
                      selectedOrder.shipping_address_snapshot?.recipient_name}
                  </div>
                  <div className="text-muted-foreground">
                    WhatsApp:{" "}
                    {selectedOrder.shipping_whatsapp ||
                      selectedOrder.shipping_address_snapshot?.whatsapp ||
                      "-"}
                  </div>
                  <div className="text-muted-foreground leading-relaxed pt-1">
                    {selectedOrder.shipping_address ||
                      selectedOrder.shipping_address_snapshot?.address}
                    <br />
                    {[
                      selectedOrder.shipping_kecamatan ||
                        selectedOrder.shipping_address_snapshot?.district,
                      selectedOrder.shipping_city ||
                        selectedOrder.shipping_address_snapshot?.city,
                      selectedOrder.shipping_province ||
                        selectedOrder.shipping_address_snapshot?.province,
                      selectedOrder.shipping_postal_code ||
                        selectedOrder.shipping_address_snapshot?.postal_code,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </div>
                </div>
              </div>

              {/* Dedicated Shipping & Estimation Information Section */}
              <div>
                <h4 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2 flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-brand-pink" />
                  <span>Informasi Pengiriman</span>
                </h4>
                <div className="p-4 rounded-2xl bg-white border border-border/80 space-y-3.5">
                  {/* Grid details */}
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-3 bg-brand-warm/30 rounded-xl border border-border/60">
                      <span className="text-[11px] text-muted-foreground block">Kurir</span>
                      <span className="font-bold text-foreground uppercase tracking-wide text-xs sm:text-sm block mt-0.5">
                        {selectedOrder.shipping_courier || selectedOrder.shipping_method || "-"}
                      </span>
                    </div>

                    <div className="p-3 bg-brand-warm/30 rounded-xl border border-border/60">
                      <span className="text-[11px] text-muted-foreground block">Layanan</span>
                      <span className="font-semibold text-foreground text-xs sm:text-sm block mt-0.5">
                        {selectedOrder.shipping_service || "Reguler"}
                      </span>
                    </div>

                    <div className="p-3 bg-brand-warm/30 rounded-xl border border-border/60">
                      <span className="text-[11px] text-muted-foreground block">Estimasi Tiba</span>
                      <span className="font-semibold text-brand-pink text-xs sm:text-sm block mt-0.5">
                        {formatEtdDisplay(selectedOrder.shipping_etd)}
                      </span>
                    </div>

                    <div className="p-3 bg-brand-warm/30 rounded-xl border border-border/60">
                      <span className="text-[11px] text-muted-foreground block">Status</span>
                      <span className="font-semibold text-foreground text-xs sm:text-sm block mt-0.5">
                        {STATUS_CONFIG[selectedOrder.status]?.label || selectedOrder.status}
                      </span>
                    </div>

                    {Boolean(selectedOrder.total_weight) && (
                      <div className="col-span-2 p-2.5 bg-gray-50 rounded-xl border border-border/60 flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Total Berat Paket:</span>
                        <span className="font-medium text-foreground">
                          {selectedOrder.total_weight}g (~{selectedOrder.total_weight_kg || Math.ceil((selectedOrder.total_weight || 0) / 1000)} kg)
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Resi Box */}
                  {selectedOrder.tracking_number ? (
                    <div className="pt-2 border-t border-border/60">
                      <div className="p-3.5 bg-pink-50/70 border border-pink-200/90 rounded-xl space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-brand-pink uppercase tracking-wider flex items-center gap-1.5">
                            <Truck className="w-3.5 h-3.5" />
                            Nomor Resi
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyTracking(selectedOrder.tracking_number!)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-pink-200 text-xs font-medium text-brand-pink hover:bg-pink-100/50 cursor-pointer transition-colors shadow-2xs"
                            title="Salin nomor resi"
                          >
                            {isTrackingCopied ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-600 font-semibold">Tersalin</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 text-brand-pink" />
                                <span>Salin Resi</span>
                              </>
                            )}
                          </button>
                        </div>
                        <div className="font-mono font-bold text-sm sm:text-base text-foreground tracking-wider">
                          {selectedOrder.tracking_number}
                        </div>
                        <p className="text-[10px] text-muted-foreground leading-relaxed">
                          Gunakan nomor resi di atas untuk melacak status paket pesanan Anda melalui pihak ekspedisi{" "}
                          <span className="font-semibold text-foreground uppercase">
                            {selectedOrder.shipping_courier || selectedOrder.shipping_method}
                          </span>.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-2 border-t border-border/60">
                      <div className="p-3 bg-gray-50 border border-gray-200/80 rounded-xl text-xs text-muted-foreground flex items-center gap-2">
                        <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span>Nomor resi akan muncul setelah pesanan diserahkan ke pihak ekspedisi.</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Order Items Table */}
              <div>
                <h4 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-brand-pink" />
                  <span>Daftar Produk ({selectedOrder.items?.length || 0})</span>
                </h4>
                <div className="rounded-2xl border border-border/80 divide-y divide-border/60 overflow-hidden bg-white">
                  {selectedOrder.items && selectedOrder.items.length > 0 ? (
                    selectedOrder.items.map((item) => (
                      <div
                        key={item.id}
                        className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-12 h-12 rounded-xl bg-brand-warm/60 border border-border/60 overflow-hidden shrink-0 flex items-center justify-center">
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
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground truncate">
                              {item.product_name}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 flex-wrap">
                              {item.variant_name && (
                                <span className="inline-block text-[11px] font-medium text-brand-pink bg-pink-50 px-1.5 py-0.5 rounded border border-pink-200/60">
                                  Varian: {item.variant_name}
                                </span>
                              )}
                              {item.sku && <span>· SKU: {item.sku}</span>}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col sm:items-end gap-2 shrink-0">
                          <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 sm:text-right">
                            <div className="text-muted-foreground text-xs">
                              {item.quantity} × {formatRupiah(item.unit_price)}
                            </div>
                            <div className="font-bold text-foreground">
                              {formatRupiah(item.subtotal)}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 text-xs text-muted-foreground text-center">
                      Detail produk tidak tersedia.
                    </div>
                  )}
                </div>
              </div>

              {/* Order Summary / Cost breakdown */}
              <div className="p-4 rounded-2xl bg-brand-warm border border-border/80 space-y-2 text-xs sm:text-sm">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Subtotal Produk</span>
                  <span className="font-medium text-foreground">
                    {formatRupiah(selectedOrder.subtotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Ongkos Kirim</span>
                  <span className="font-medium text-foreground">
                    {selectedOrder.shipping_cost === 0
                      ? "Gratis"
                      : formatRupiah(selectedOrder.shipping_cost)}
                  </span>
                </div>
                <div className="border-t border-border/60 pt-2 flex items-center justify-between font-bold text-sm sm:text-base text-foreground">
                  <span>Total Tagihan</span>
                  <span className="text-brand-pink-dark">
                    {formatRupiah(selectedOrder.total)}
                  </span>
                </div>
              </div>

              {/* Notice if paid or processing (cannot cancel directly) */}
              {selectedOrder.status !== "cancelled" && selectedOrder.payment_status === "paid" && (
                <div className="p-3.5 bg-amber-50/80 border border-amber-200/80 rounded-2xl text-xs text-amber-800 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Pembayaran Sudah Terverifikasi</span>
                    <span className="text-amber-700 leading-relaxed">
                      Pesanan yang pembayarannya telah terverifikasi tidak dapat dibatalkan langsung. Silakan hubungi Admin melalui WhatsApp jika ingin mengajukan pembatalan dan penanganan refund.
                    </span>
                  </div>
                </div>
              )}

              {selectedOrder.status === "processing" && (
                <div className="p-3.5 bg-blue-50/80 border border-blue-200/80 rounded-2xl text-xs text-blue-800 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Pesanan Sedang Diproses</span>
                    <span className="text-blue-700 leading-relaxed">
                      Pesanan yang sedang disiapkan/diproses tidak dapat dibatalkan secara mandiri. Silakan hubungi Admin untuk informasi lebih lanjut.
                    </span>
                  </div>
                </div>
              )}

              {/* Order Notes (if any) */}
              {selectedOrder.notes && (
                <div className="p-4 rounded-2xl bg-white border border-border/80 text-xs">
                  <span className="font-semibold text-foreground block mb-1">
                    Catatan Pesanan:
                  </span>
                  <p className="text-muted-foreground whitespace-pre-wrap">
                    {selectedOrder.notes}
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 border-t border-border/60 bg-white flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
                {/* Batalkan Pesanan Button (Customer) */}
                {["pending", "confirmed"].includes(selectedOrder.status) &&
                  ["unpaid", "waiting_verification", "rejected"].includes(selectedOrder.payment_status) && (
                    <button
                      type="button"
                      onClick={() => {
                        setCancelReason("");
                        setCancelNotes("");
                        setCancelError(null);
                        setShowCancelDialog(true);
                      }}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full border border-rose-300 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 transition-colors shadow-2xs"
                    >
                      <XCircle className="w-3.5 h-3.5 text-rose-600" />
                      <span>Batalkan Pesanan</span>
                    </button>
                  )}

                <a
                  href={`https://wa.me/6281234567890?text=${encodeURIComponent(
                    `Halo Admin KREZOEMA, saya ingin menanyakan status pesanan saya: ${selectedOrder.order_number}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full border border-border text-xs font-semibold text-foreground hover:bg-brand-warm transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tanya Admin via WhatsApp</span>
                </a>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-full sm:w-auto px-6 py-2 rounded-full bg-foreground text-background font-semibold text-xs sm:text-sm hover:opacity-90 transition-opacity"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DIALOG KONFIRMASI PEMBATALAN PESANAN PELANGGAN */}
      {showCancelDialog && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={() => {
              if (!isCancelling) setShowCancelDialog(false);
            }}
          />

          <div className="relative z-10 w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-border/80 overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 border-b border-border/60 flex items-center justify-between bg-rose-50/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                  <XCircle className="w-5 h-5 stroke-[2]" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground text-sm sm:text-base">
                    Batalkan Pesanan
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5 font-mono">
                    {selectedOrder.order_number}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isCancelling) setShowCancelDialog(false);
                }}
                disabled={isCancelling}
                className="w-8 h-8 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm">
              <p className="text-muted-foreground leading-relaxed">
                Apakah Anda yakin ingin membatalkan pesanan ini? Stok produk yang dipesan akan dikembalikan ke sistem dan pesanan Anda tidak akan diproses lebih lanjut.
              </p>

              {/* Order Info Card */}
              <div className="p-3.5 bg-brand-warm rounded-2xl border border-border/80 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Nomor Pesanan:</span>
                  <span className="font-mono font-bold text-foreground">{selectedOrder.order_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Tagihan:</span>
                  <span className="font-extrabold text-brand-pink-dark">{formatRupiah(selectedOrder.total)}</span>
                </div>
              </div>

              {cancelError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{cancelError}</span>
                </div>
              )}

              {/* Pilihan Alasan Pembatalan */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-foreground uppercase tracking-wider">
                  Pilih Alasan Pembatalan <span className="text-rose-600">*</span>
                </label>
                <div className="space-y-1.5">
                  {CUSTOMER_CANCEL_REASONS.map((reason) => (
                    <label
                      key={reason}
                      className={`flex items-center gap-3 p-3 rounded-xl border text-xs sm:text-sm cursor-pointer transition-all ${
                        cancelReason === reason
                          ? "border-rose-400 bg-rose-50/60 font-semibold text-rose-950 shadow-2xs"
                          : "border-border/80 bg-white hover:bg-brand-warm/50 text-foreground"
                      }`}
                    >
                      <input
                        type="radio"
                        name="cancelReason"
                        value={reason}
                        checked={cancelReason === reason}
                        onChange={(e) => {
                          setCancelReason(e.target.value);
                          setCancelError(null);
                        }}
                        className="text-rose-600 focus:ring-rose-500 w-4 h-4"
                      />
                      <span>{reason}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Input Keterangan Alasan Lainnya / Tambahan */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-foreground uppercase tracking-wider">
                  Keterangan {cancelReason === "Alasan lainnya" ? (
                    <span className="text-rose-600">* (Wajib diisi)</span>
                  ) : (
                    <span className="text-muted-foreground font-normal lowercase">(opsional)</span>
                  )}
                </label>
                <textarea
                  rows={3}
                  value={cancelNotes}
                  onChange={(e) => {
                    setCancelNotes(e.target.value);
                    setCancelError(null);
                  }}
                  placeholder={
                    cancelReason === "Alasan lainnya"
                      ? "Jelaskan alasan pembatalan Anda..."
                      : "Tuliskan catatan tambahan jika ada..."
                  }
                  className="w-full p-3 rounded-xl border border-border/80 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-400 resize-none"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-4 sm:p-5 border-t border-border/60 bg-white flex flex-col sm:flex-row items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowCancelDialog(false)}
                disabled={isCancelling}
                className="w-full sm:w-auto px-5 py-2.5 rounded-full border border-border text-xs font-semibold text-foreground hover:bg-brand-warm transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleCancelOrderSubmit}
                disabled={isCancelling}
                className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 shadow-xs disabled:opacity-50"
              >
                {isCancelling ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Membatalkan Pesanan...</span>
                  </>
                ) : (
                  <span>Konfirmasi Batalkan Pesanan</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REVIEW FORM MODAL */}
      {reviewTargetItem && (
        <ReviewFormModal
          item={reviewTargetItem}
          onClose={() => setReviewTargetItem(null)}
          onSuccess={handleReviewSuccess}
        />
      )}
    </div>
  );
}
