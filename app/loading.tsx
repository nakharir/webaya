import React from "react";

export default function RootLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground text-sm">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 rounded-full border-2 border-brand-pink border-t-transparent animate-spin" />
        <span>Memuat halaman...</span>
      </div>
    </div>
  );
}
