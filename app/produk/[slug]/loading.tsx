import React from "react";
import Navbar from "@/components/krezoema/Navbar";
import Footer from "@/components/krezoema/Footer";

export default function ProductDetailLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground antialiased">
      <Navbar />
      <main className="flex-1 w-full overflow-x-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10 animate-pulse">
          {/* Breadcrumb skeleton */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 sm:mb-8 pb-4 border-b border-border/60">
            <div className="h-4 w-36 bg-brand-warm rounded-full" />
            <div className="h-4 w-56 bg-brand-warm rounded-full" />
          </div>

          {/* Product detail 2-column skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 mb-14 sm:mb-20">
            <div className="aspect-square rounded-2xl bg-brand-warm border border-border/60" />
            <div className="space-y-4 py-2">
              <div className="h-4 w-28 bg-brand-warm rounded-full" />
              <div className="h-8 w-3/4 bg-brand-warm rounded-lg" />
              <div className="h-7 w-1/3 bg-brand-warm rounded-lg" />
              <div className="h-24 w-full bg-brand-warm rounded-xl mt-4" />
              <div className="h-12 w-full bg-brand-warm rounded-full mt-6" />
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
