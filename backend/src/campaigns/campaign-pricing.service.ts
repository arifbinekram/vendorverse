// Campaign-এর দাম: কোন product এখন কোন চলমান campaign-এ কত দামে।
// Product page, homepage, search, checkout আর order — সব জায়গায় এই একই হিসাব ব্যবহার হয়,
// তাই customer যে দাম দেখে, order-এও ঠিক সেই দাম বসে।
import { ConflictException, Injectable } from "@nestjs/common";
import type { Prisma } from "@prisma/client";

import { PrismaService } from "../prisma/prisma.service";
import { liveCampaignWhere } from "./campaign-view";

// একটা product-এর চলমান deal
export type LiveDeal = {
  campaignProductId: string; // CampaignProduct row-এর id (বিক্রি গোনার জন্য)
  dealPrice: number; // campaign-এর দাম (৳)
  stockLimit: number; // campaign-এর জন্য মোট কতগুলো রাখা
  remaining: number; // campaign stock-এ আর কতগুলো বাকি
  campaign: { slug: string; name: string; endsAt: string }; // product page-এর badge-এর জন্য
};

// সাধারণ database client বা transaction-এর client — দুটোই চলে
type Db = Prisma.TransactionClient;

// product-এ deal বসানো: দেখানোর দাম = campaign দাম, কাটা দাম = আগের দাম, regularPrice = campaign ছাড়া দাম
export function applyDeal<T extends { price: number; originalPrice: number }>(product: T, deal?: LiveDeal) {
  if (!deal) return { ...product, regularPrice: product.price, campaign: null }; // deal নেই → দাম যেমন ছিল
  return {
    ...product,
    price: deal.dealPrice, // campaign-এর দাম
    originalPrice: Math.max(product.originalPrice, product.price), // কাটা দাম কখনো campaign দামের চেয়ে কম নয়
    regularPrice: product.price, // campaign ছাড়া দাম
    campaign: deal.campaign, // কোন campaign-এর দাম
  };
}

@Injectable()
export class CampaignPricingService {
  constructor(private readonly prisma: PrismaService) {}

  // productId → সবচেয়ে সস্তা চলমান deal (deal না থাকলে map-এ থাকে না)
  async getLiveDeals(productIds: string[], db: Db = this.prisma): Promise<Map<string, LiveDeal>> {
    const deals = new Map<string, LiveDeal>();
    if (productIds.length === 0) return deals; // খালি list → query লাগে না

    const rows = await db.campaignProduct.findMany({
      where: { productId: { in: productIds }, campaign: liveCampaignWhere() }, // শুধু এখন চলমান campaign
      include: {
        campaign: { select: { slug: true, name: true, endsAt: true } },
        product: { select: { price: true } },
      },
    });

    for (const row of rows) {
      const remaining = row.stockLimit - row.soldCount; // campaign stock-এ কতগুলো বাকি
      if (row.dealPrice >= row.product.price || remaining <= 0) continue; // দাম না কমলে বা stock শেষ হলে deal নয়
      const current = deals.get(row.productId);
      if (current && current.dealPrice <= row.dealPrice) continue; // আগের deal আরও সস্তা → সেটাই থাকে
      deals.set(row.productId, {
        campaignProductId: row.id,
        dealPrice: row.dealPrice,
        stockLimit: row.stockLimit,
        remaining,
        campaign: { slug: row.campaign.slug, name: row.campaign.name, endsAt: row.campaign.endsAt.toISOString() },
      });
    }
    return deals;
  }

  // যতগুলো কিনছে ততগুলো campaign stock-এ থাকলে তবেই deal-এর দাম (না থাকলে সাধারণ দাম)
  dealFor(deals: Map<string, LiveDeal>, productId: string, quantity: number): LiveDeal | undefined {
    const deal = deals.get(productId);
    return deal && deal.remaining >= quantity ? deal : undefined;
  }

  // product-এর list-এ campaign-এর দাম বসানো (Products API আর search এটা ডাকে)
  async withDealPrices<T extends { id: string; price: number; originalPrice: number }>(products: T[]) {
    const deals = await this.getLiveDeals(products.map((product) => product.id));
    return products.map((product) => applyDeal(product, deals.get(product.id)));
  }

  // order হলে campaign-এ বিক্রি গোনা (progress bar বাড়ে); এর মধ্যে stock শেষ হয়ে গেলে order আটকায়
  async recordDealSale(db: Db, deal: LiveDeal, quantity: number) {
    const updated = await db.campaignProduct.updateMany({
      where: { id: deal.campaignProductId, soldCount: { lte: deal.stockLimit - quantity } }, // এখনো জায়গা আছে কিনা
      data: { soldCount: { increment: quantity } },
    });
    if (updated.count !== 1) {
      throw new ConflictException("Campaign stock changed while you were checking out. Please review your cart.");
    }
  }
}
