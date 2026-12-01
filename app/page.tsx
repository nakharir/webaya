import React from "react";
import HeroSection from "@/components/krezoema/HeroSection";
import CategorySection from "@/components/krezoema/CategorySection";
import FeaturedProducts from "@/components/krezoema/FeaturedProducts";
import BrandStory from "@/components/krezoema/BrandStory";
import CraftValues from "@/components/krezoema/CraftValues";
import CollectionCTA from "@/components/krezoema/CollectionCTA";

export default function HomePage() {
  return (
    <div className="flex-1 flex flex-col bg-background text-foreground antialiased selection:bg-brand-pink-soft selection:text-brand-pink-dark">
      {/* Main Homepage Flow */}
      <main className="flex-1 w-full overflow-x-hidden">
        {/* 1. Hero Section */}
        <HeroSection />

        {/* 2. Category / Material Section */}
        <CategorySection />

        {/* 3. Featured Products */}
        <FeaturedProducts />

        {/* 4. Brand Story */}
        <BrandStory />

        {/* 5. Craft Values (KRE - ZO - EMA) */}
        <CraftValues />

        {/* 6. Collection CTA */}
        <CollectionCTA />
      </main>
    </div>
  );
}