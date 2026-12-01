// Campaign-এর ছোট helper: status হিসাব, আর database-এর row → frontend-এর JSON আকার
import type { Campaign, CampaignProduct, Prisma } from "@prisma/client";

// campaign-এর অবস্থা: আসন্ন, চলমান, শেষ, বা admin বন্ধ করে রেখেছে
export type CampaignStatus = "UPCOMING" | "LIVE" | "ENDED" | "OFF";

// status database-এ লেখা থাকে না — প্রতিবার এখনকার সময়ের সাথে তুলনা করে বের করা হয়
export function getCampaignStatus(
  campaign: Pick<Campaign, "isActive" | "startsAt" | "endsAt">,
  now = new Date(),
): CampaignStatus {
  if (!campaign.isActive) return "OFF"; // admin বন্ধ করেছে
  if (now < campaign.startsAt) return "UPCOMING"; // এখনো শুরু হয়নি
  if (now > campaign.endsAt) return "ENDED"; // সময় শেষ
  return "LIVE"; // এখন চলছে
}

// Prisma query-র শর্ত: শুধু এখন চলমান campaign (চালু + শুরু হয়েছে + শেষ হয়নি)
export function liveCampaignWhere(now = new Date()): Prisma.CampaignWhereInput {
  return { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } };
}

// product-এর সাথে category, store আর vendor একসাথে আনার নিয়ম
export const productInclude = { category: true, store: { include: { vendor: true } } } satisfies Prisma.ProductInclude;
export type ProductWithShop = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

// campaign-এর product list তাদের product-সহ, ঠিক ক্রমে আনার নিয়ম
export const campaignItemsQuery = {
  include: { product: { include: productInclude } },
  orderBy: { sortOrder: "asc" },
} satisfies Prisma.Campaign$productsArgs;

// product, তার store আর vendor — তিনটাই চালু থাকলে তবেই customer দেখবে
export function isVisible(product: ProductWithShop): boolean {
  return product.status === "ACTIVE" && product.store.status === "ACTIVE" && product.store.vendor.status === "ACTIVE";
}

// database-এর product → frontend-এর Product type-এর আকার
export function toProductView(product: ProductWithShop) {
  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    image: product.image,
    imageBg: product.imageBg,
    price: product.price,
    originalPrice: product.originalPrice,
    rating: product.rating,
    reviews: product.reviews,
    sold: product.sold,
    stockQuantity: product.stockQuantity,
    isMall: product.isMall,
    freeDelivery: product.freeDelivery,
    category: product.category.slug, // category-র শুধু slug
    store: product.store.name, // দোকানের নাম
    vendor: product.store.vendor.displayName, // মালিক vendor
    location: product.store.location, // দোকানের শহর
  };
}

// campaign-এর একটা product: দেখানোর দাম = campaign-এর দাম, কাটা দাম = আগের দাম
export function toCampaignProductView(item: CampaignProduct & { product: ProductWithShop }) {
  const product = toProductView(item.product);
  return {
    ...product,
    price: item.dealPrice, // campaign-এর দাম
    originalPrice: Math.max(product.originalPrice, product.price), // কাটা দাম (কখনো campaign দামের চেয়ে কম নয়)
    regularPrice: product.price, // campaign ছাড়া সাধারণ দাম
    stockLimit: item.stockLimit, // campaign-এর stock
    soldCount: item.soldCount, // campaign-এ বিক্রি
    soldPercent: item.stockLimit > 0 ? Math.min(100, Math.round((item.soldCount * 100) / item.stockLimit)) : 0, // progress bar-এর %
  };
}

// campaign → frontend-এর summary (banner-এর লেখা, সময় আর status)
export function toCampaignSummary(campaign: Campaign, now = new Date()) {
  return {
    id: campaign.id,
    slug: campaign.slug,
    name: campaign.name,
    type: campaign.type,
    tag: campaign.tag,
    title: campaign.title,
    subtitle: campaign.subtitle,
    description: campaign.description,
    ctaLabel: campaign.ctaLabel,
    background: campaign.background,
    images: campaign.images,
    startsAt: campaign.startsAt.toISOString(),
    endsAt: campaign.endsAt.toISOString(),
    isActive: campaign.isActive,
    showOnHome: campaign.showOnHome,
    sortOrder: campaign.sortOrder,
    status: getCampaignStatus(campaign, now), // এই মুহূর্তের অবস্থা
  };
}
