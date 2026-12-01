import React from "react";
import type { Metadata } from "next";
import CheckoutContent from "@/components/krezoema/CheckoutContent";

export const metadata: Metadata = {
  title: "Checkout — KREZOEMA",
  description: "Lengkapi informasi untuk melanjutkan pesanan KREZOEMA.",
  openGraph: {
    title: "Checkout — KREZOEMA",
    description: "Lengkapi informasi untuk melanjutkan pesanan KREZOEMA.",
  },
};

export default function CheckoutPage() {
  return (
    <div className="flex-1 flex flex-col bg-background text-foreground antialiased selection:bg-brand-pink-soft selection:text-brand-pink-dark">
      {/* Main Checkout Flow */}
      <main className="flex-1 w-full overflow-x-hidden">
        <CheckoutContent />
      </main>
    </div>
  );
}
