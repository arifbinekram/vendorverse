import { notFound } from "next/navigation";
import { Suspense } from "react";

import CampaignHero from "@/components/campaign/CampaignHero";
import VoucherList from "@/components/campaign/VoucherList";
import FlashSaleCard from "@/components/product/FlashSaleCard";
import ProductCard from "@/components/product/ProductCard";
import { getCampaign } from "@/lib/api";

// Campaign page: /campaign/12-12-grand-sale — banner, voucher আর campaign দামে product
// data database থেকে আসে, তাই আসা পর্যন্ত Suspense-এর "Loading" দেখায়
export default function CampaignPage({ params }: PageProps<"/campaign/[slug]">) {
  return (
    <Suspense fallback={<div className="page-container py-8 text-sm text-muted">Loading campaign...</div>}>
      <CampaignContent params={params} />
    </Suspense>
  );
}

async function CampaignContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; // URL থেকে slug
  const data = await getCampaign(slug);
  if (!data) notFound(); // এমন campaign নেই বা বন্ধ → "coming soon" page

  const { campaign, products, vouchers } = data;
  const isFlash = campaign.type === "FLASH_SALE"; // Flash Sale-এ বিক্রির bar-ওয়ালা card

  return (
    <div className="page-container space-y-6 py-4">
      <CampaignHero campaign={campaign} />

      {/* campaign-এর voucher */}
      {vouchers.length > 0 && (
        <section aria-labelledby="campaign-vouchers">
          <h2 id="campaign-vouchers" className="mb-3 text-xl font-bold tracking-tight">
            Campaign vouchers
          </h2>
          <VoucherList vouchers={vouchers} />
        </section>
      )}

      {/* campaign-এর product */}
      <section aria-labelledby="campaign-products">
        <div className="mb-3 flex flex-wrap items-baseline gap-2">
          <h2 id="campaign-products" className="text-xl font-bold tracking-tight">
            {isFlash ? "Flash deals" : "Campaign deals"}
          </h2>
          <span className="text-sm text-muted">{products.length} products</span>
        </div>
        {campaign.status === "UPCOMING" && (
          <p className="mb-3 rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-900">
            This campaign has not started yet. These deal prices go live when the countdown ends.
          </p>
        )}
        {campaign.status === "ENDED" && (
          <p className="mb-3 rounded-lg bg-zinc-100 px-4 py-2 text-sm text-zinc-700">
            This campaign has ended. The prices below were its campaign prices.
          </p>
        )}
        {products.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {products.map((product) =>
              isFlash ? (
                <FlashSaleCard key={product.id} product={product} />
              ) : (
                <ProductCard key={product.id} product={product} />
              ),
            )}
          </div>
        ) : (
          <p className="text-sm text-muted">No products have been added to this campaign yet.</p>
        )}
      </section>
    </div>
  );
}
