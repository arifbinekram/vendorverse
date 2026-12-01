import Link from "next/link";

import type { Banner, Category, Voucher } from "@/types";

import CategorySidebar from "./CategorySidebar";
import HeroCarousel from "./HeroCarousel";
import SidePanel from "./SidePanel";

type HeroSectionProps = {
  banners: Banner[]; // carousel-এর slide (চলমান campaign)
  categories: Category[]; // বাম পাশের menu
  vouchers: Voucher[]; // ডান পাশের card-এর voucher
};

// Homepage-এর প্রথম অংশ: [category menu] [banner slider] [coins + vouchers]
// ছোট screen-এ শুধু slider থাকে, বড় screen-এ তিনটাই পাশাপাশি
export default function HeroSection({ banners, categories, vouchers }: HeroSectionProps) {
  return (
    <section className="flex gap-4">
      <CategorySidebar categories={categories} />
      {banners.length > 0 ? (
        <HeroCarousel banners={banners} />
      ) : (
        // কোনো campaign না চললে slider-এর জায়গায় সাধারণ একটা box
        <div className="flex h-48 min-w-0 flex-1 flex-col items-center justify-center rounded-xl bg-brand-800 px-6 text-center text-white sm:h-72 lg:h-auto lg:min-h-[362px]">
          <p className="text-2xl font-black">Welcome to VendorVerse</p>
          <p className="mt-2 text-sm opacity-80">No campaign is running right now.</p>
          <Link href="/campaigns" className="mt-4 rounded-lg bg-gold px-4 py-2 text-sm font-bold text-brand-900">
            See upcoming campaigns →
          </Link>
        </div>
      )}
      <SidePanel vouchers={vouchers} />
    </section>
  );
}
