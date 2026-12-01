import React from "react";
import Navbar from "@/components/krezoema/Navbar";
import Footer from "@/components/krezoema/Footer";

export default function KoleksiLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground antialiased">
      <Navbar />
      <main className="flex-1 w-full overflow-x-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 animate-pulse">
          <div className="h-8 w-64 bg-brand-warm rounded-lg mb-3" />
          <div className="h-4 w-96 max-w-full bg-brand-warm rounded-full mb-8" />
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl bg-white border border-border p-3 sm:p-4"
              >
                <div className="aspect-square rounded-xl bg-brand-warm mb-3" />
                <div className="h-3 bg-brand-warm rounded-full w-1/3 mb-2" />
                <div className="h-4 bg-brand-warm rounded-full w-3/4 mb-3" />
                <div className="h-4 bg-brand-warm rounded-full w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
