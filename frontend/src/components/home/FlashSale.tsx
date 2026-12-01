import { Zap } from "lucide-react";
import Link from "next/link";

import FlashSaleCard from "@/components/product/FlashSaleCard";
import type { FlashSaleData } from "@/types";

import CountdownTimer from "./CountdownTimer";

// "Flash Sale" অংশ: শিরোনাম, countdown (campaign শেষ হওয়া পর্যন্ত), "SHOP ALL" button, আর ৬টা card
// data আসে database-এর FLASH_SALE campaign থেকে; কোনো Flash Sale না চললে অংশটাই লুকানো থাকে
export default function FlashSale({ flashSale }: { flashSale: FlashSaleData }) {
  const { campaign, products } = flashSale;
  if (!campaign || products.length === 0) return null;

  return (
    <section aria-labelledby="flash-sale-title">
      {/* উপরের সারি */}
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <h2 id="flash-sale-title" className="text-xl font-bold tracking-tight">
          Flash Sale
        </h2>
        <span className="flex items-center gap-1 rounded-full bg-accent-50 px-2.5 py-1 text-[11px] font-semibold text-accent-600">
          <Zap size={12} strokeWidth={2.4} aria-hidden="true" />
          On Sale Now
        </span>
        <CountdownTimer endsAt={campaign.endsAt} />
        <Link
          href={`/campaign/${campaign.slug}`}
          className="ml-auto rounded-md border border-accent-500 px-3 py-1.5 text-xs font-semibold text-accent-600 hover:bg-accent-50"
        >
          SHOP ALL PRODUCTS
        </Link>
      </div>

      {/* card-এর grid: mobile-এ ২টা, tablet-এ ৩টা, বড় screen-এ ৬টা পাশাপাশি */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {products.slice(0, 6).map((product) => (
          <FlashSaleCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
