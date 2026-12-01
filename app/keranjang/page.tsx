import React from "react";
import type { Metadata } from "next";
import CartContent from "@/components/krezoema/CartContent";

export const metadata: Metadata = {
  title: "Keranjang Belanja — KREZOEMA",
  description:
    "Periksa dan selesaikan pesanan material craft, manik-manik, dan perlengkapan kreasi buatan tangan Anda di KREZOEMA.",
  openGraph: {
    title: "Keranjang Belanja — KREZOEMA",
    description:
      "Periksa dan selesaikan pesanan material craft, manik-manik, dan perlengkapan kreasi buatan tangan Anda di KREZOEMA.",
  },
};

export default function KeranjangPage() {
  return (
    <div className="flex-1 flex flex-col bg-background text-foreground antialiased selection:bg-brand-pink-soft selection:text-brand-pink-dark">
      {/* Main Cart Flow */}
      <main className="flex-1 w-full overflow-x-hidden">
        <CartContent />
      </main>
    </div>
  );
}
