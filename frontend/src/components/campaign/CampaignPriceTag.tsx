import Link from "next/link";

import CountdownTimer from "@/components/home/CountdownTimer";
import { formatPrice } from "@/lib/format";
import type { ProductCampaign } from "@/types";

type CampaignPriceTagProps = {
  campaign: ProductCampaign; // কোন campaign-এর দাম
  price: number; // campaign-এর দাম
  regularPrice?: number; // campaign ছাড়া দাম
};

// Product page-এর দামের উপরে রঙিন পট্টি: "⚡ 12.12 Grand Sale price · Ending in 11d 05:14:37"
// সময় শেষ হলে CountdownTimer page refresh করে → দাম নিজে থেকেই আগের দামে ফেরে
export default function CampaignPriceTag({ campaign, price, regularPrice }: CampaignPriceTagProps) {
  const saving = regularPrice !== undefined ? regularPrice - price : 0; // campaign-এ কত টাকা কম

  return (
    <div className="mb-3 rounded-lg bg-gradient-to-r from-accent-500 to-brand-600 px-3 py-2 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href={`/campaign/${campaign.slug}`} className="text-sm font-bold hover:underline">
          ⚡ {campaign.name} price
        </Link>
        <CountdownTimer endsAt={campaign.endsAt} tone="light" />
      </div>
      {saving > 0 && regularPrice !== undefined && (
        <p className="mt-1 text-xs text-white/90">
          Regular price {formatPrice(regularPrice)} · you save {formatPrice(saving)}
        </p>
      )}
    </div>
  );
}
