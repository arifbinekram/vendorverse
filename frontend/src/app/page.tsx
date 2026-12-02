import { Suspense } from "react";
import { connection } from "next/server";

import CategoryGrid from "@/components/home/CategoryGrid";
import FlashSale from "@/components/home/FlashSale";
import HeroSection from "@/components/home/HeroSection";
import JustForYou from "@/components/home/JustForYou";
import ServiceBar from "@/components/home/ServiceBar";
import {
  getBanners,
  getCategoryTiles,
  getFlashSale,
  getHomeVouchers,
  getJustForYouProducts,
  getSidebarCategories,
} from "@/lib/api";

// Homepage (http://localhost:3000/) — Daraz-এর মতো ক্রমে সাজানো:
// Hero (category + banner + coins) → service bar → Flash Sale → Categories → Just For You
// সব data PostgreSQL থেকে আসে, তাই data আসা পর্যন্ত Suspense-এর "Loading" দেখায়
export default function HomePage() {
  return (
    <Suspense fallback={<div className="page-container py-8 text-sm text-muted">Loading VendorVerse...</div>}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  await connection();

  // সব data একসাথে আনা — একটার জন্য আরেকটা অপেক্ষা করে না (Promise.all)
  const [banners, sidebarCategories, flashSale, categoryTiles, justForYouProducts, homeVouchers] = await Promise.all([
    getBanners(), // চলমান campaign-এর banner
    getSidebarCategories(),
    getFlashSale(), // চলমান Flash Sale campaign
    getCategoryTiles(),
    getJustForYouProducts(),
    getHomeVouchers(), // ডান পাশের card-এর voucher
  ]);

  return (
    <div className="page-container space-y-6 py-4">
      {/* screen reader আর Google-এর জন্য page-এর মূল শিরোনাম (চোখে দেখা যায় না) */}
      <h1 className="sr-only">VendorVerse — Online Shopping in Bangladesh</h1>
      <HeroSection banners={banners} categories={sidebarCategories} vouchers={homeVouchers} />
      <ServiceBar />
      <FlashSale flashSale={flashSale} />
      <CategoryGrid categories={categoryTiles} />
      <JustForYou products={justForYouProducts} />
    </div>
  );
}
