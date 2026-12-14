// Search, category page আর New Arrivals — তিনটাই আসলে product-এর list; শুধু filter আর sort আলাদা।
// তাই তিন page-এর জন্য একটাই function: find()
import { Injectable } from "@nestjs/common";
import type { Prisma } from "@prisma/client";

import { CampaignPricingService } from "../campaigns/campaign-pricing.service";
import { productInclude, toProductView } from "../campaigns/campaign-view";
import { PrismaService } from "../prisma/prisma.service";
import { BrowseQueryDto, BrowseSort } from "./browse.dto";

// শুধু বিক্রিযোগ্য product: product, দোকান আর vendor — তিনটাই চালু
const sellable: Prisma.ProductWhereInput = {
  status: "ACTIVE",
  store: { is: { status: "ACTIVE", vendor: { is: { status: "ACTIVE" } } } },
};

// একটা শব্দ কোথায় খুঁজবে: প্রথমে product-এর নাম, brand আর দোকানের নামে;
// সেখানে কিছু না পেলে category-র নামেও (যেমন "groceries" লিখলে পুরো Groceries category)
function matchWord(word: string, inCategoryNames: boolean): Prisma.ProductWhereInput {
  const has = { contains: word, mode: "insensitive" as const }; // ছোট-বড় হাতের অক্ষর এক ধরা
  const where: Prisma.ProductWhereInput[] = [{ title: has }, { brand: has }, { store: { is: { name: has } } }];
  if (inCategoryNames) {
    where.push({ category: { is: { name: has } } }, { category: { is: { parent: { is: { name: has } } } } });
  }
  return { OR: where };
}

// search-এর লেখার সাথে নাম কতটা মেলে (Best Match sort-এর জন্য)
function matchScore(title: string, words: string[], q: string): number {
  const name = title.toLowerCase();
  let score = name.includes(q) ? 10 : 0; // পুরো লেখাটা নামে থাকলে সবচেয়ে বেশি
  if (name.startsWith(q)) score += 3; // নামের শুরুতে থাকলে আরও একটু
  for (const word of words) if (name.includes(word)) score += 2; // প্রতিটা মেলা শব্দে +২
  return score;
}

@Injectable()
export class BrowseService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pricing: CampaignPricingService, // campaign চললে campaign-এর দাম
  ) {}

  async find(query: BrowseQueryDto) {
    const q = (query.q ?? "").trim().toLowerCase();
    const words = q.split(/\s+/).filter(Boolean).slice(0, 6); // প্রতিটা শব্দ মিলতে হবে (সর্বোচ্চ ৬টা)

    // ১) database থেকে: লেখা, category (তার ছোট category-সহ), VV Mall, free delivery অনুযায়ী
    const load = (inCategoryNames: boolean) =>
      this.prisma.product.findMany({
        where: {
          ...sellable,
          AND: [
            ...words.map((word) => matchWord(word, inCategoryNames)),
            ...(query.category
              ? [{ category: { is: { OR: [{ slug: query.category }, { parent: { is: { slug: query.category } } }] } } }]
              : []),
          ],
          ...(query.mall === "1" ? { isMall: true } : {}),
          ...(query.freeDelivery === "1" ? { freeDelivery: true } : {}),
        },
        include: productInclude,
        take: 500, // অস্বাভাবিক বড় list আটকানো
      });
    let rows = await load(false); // প্রথমে নাম/brand/দোকানে
    if (rows.length === 0 && words.length > 0) rows = await load(true); // না পেলে category-র নামেও

    // ২) card-এর আকারে + campaign-এর দাম বসানো
    const cards = rows.map((row) => ({
      ...toProductView(row),
      categoryName: row.category.name, // filter-এর পাশে category-র নাম
      createdAt: row.createdAt.toISOString(), // "Newest" sort-এর জন্য
    }));
    const products = await this.pricing.withDealPrices(cards);

    // ৩) বাম পাশের filter-এর জন্য: কোন category-তে কয়টা, আর দামের সীমা
    const facetMap = new Map<string, { slug: string; name: string; count: number }>();
    for (const product of products) {
      const facet = facetMap.get(product.category) ?? { slug: product.category, name: product.categoryName, count: 0 };
      facet.count += 1;
      facetMap.set(product.category, facet);
    }
    const prices = products.map((product) => product.price);
    const priceRange = prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : null;

    // ৪) দামের filter (campaign-এর দামেই — customer যে দাম দেখে)
    const filtered = products.filter(
      (product) =>
        (query.minPrice === undefined || product.price >= query.minPrice) &&
        (query.maxPrice === undefined || product.price <= query.maxPrice),
    );

    // ৫) সাজানো আর কয়টা পাঠাবে
    const sorted = this.sort(filtered, query.sort ?? (words.length ? "best-match" : "best-selling"), words, q);
    return {
      total: sorted.length, // মোট কয়টা মিলেছে
      products: sorted.slice(0, query.limit ?? 60),
      categories: [...facetMap.values()].sort((a, b) => b.count - a.count),
      priceRange,
    };
  }

  // sort-এর নিয়ম; সমান হলে বেশি বিক্রি হওয়াটা আগে
  private sort<T extends { title: string; price: number; rating: number; reviews: number; sold: number; createdAt: string }>(
    list: T[],
    sort: BrowseSort,
    words: string[],
    q: string,
  ): T[] {
    const copy = [...list];
    const bySold = (a: T, b: T) => b.sold - a.sold;
    switch (sort) {
      case "price-asc":
        return copy.sort((a, b) => a.price - b.price || bySold(a, b)); // কম দাম আগে
      case "price-desc":
        return copy.sort((a, b) => b.price - a.price || bySold(a, b)); // বেশি দাম আগে
      case "newest":
        return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt)); // নতুন আগে
      case "top-rated":
        return copy.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews); // rating বেশি আগে
      case "best-selling":
        return copy.sort(bySold);
      case "best-match":
        if (!words.length) return copy.sort(bySold); // লেখা না থাকলে জনপ্রিয়গুলো আগে
        return copy.sort((a, b) => matchScore(b.title, words, q) - matchScore(a.title, words, q) || bySold(a, b));
    }
  }
}
