// `npm run db:seed` — PostgreSQL-এ শুরুর data ঢোকায়: category, ৫০টা product, campaign আর voucher।
// আবার চালালে duplicate হয় না (upsert), বরং campaign-এর সময় আজকের হিসাবে নতুন করে বসে — demo-র আগে "reset" হিসেবে চালানো যায়।

import { PrismaClient } from "@prisma/client";

import { buildCampaigns, buildVouchers } from "./seed-data/campaigns";
import { categoryTiles, sidebarCategories } from "./seed-data/categories";
import { justForYouOrder, products } from "./seed-data/products";

const prisma = new PrismaClient(); // database-এর সাথে কথা বলার client

// "Gadget Galaxy" → "gadget-galaxy" (products service-এর একই নিয়ম)
function toSlug(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, "-")
    .replace(/^-|-$/g, "");
}

// ১) Category — বাম menu-র ক্রম (sidebarRank) আর tile-এর ক্রম (tileRank) একই table-এ
async function seedCategories(): Promise<Map<string, string>> {
  type Row = { name: string; icon: string; description: string | null; sidebarRank: number | null; tileRank: number | null };
  const rows = new Map<string, Row>();
  const parentOf = new Map<string, string>(); // ছোট category-র slug → বড় category-র slug
  sidebarCategories.forEach((category, i) => {
    rows.set(category.slug, { name: category.name, icon: category.icon, description: category.description ?? null, sidebarRank: i + 1, tileRank: null });
  });
  categoryTiles.forEach((category, i) => {
    const old = rows.get(category.slug); // একই category দুই জায়গায় থাকলে আগের rank রাখি
    rows.set(category.slug, { name: category.name, icon: category.icon, description: category.description ?? old?.description ?? null, sidebarRank: old?.sidebarRank ?? null, tileRank: i + 1 });
    if (category.parent) parentOf.set(category.slug, category.parent);
  });

  for (const [slug, data] of rows) {
    await prisma.category.upsert({ where: { slug }, update: data, create: { slug, ...data } }); // থাকলে update, না থাকলে create
  }
  const all = await prisma.category.findMany({ select: { id: true, slug: true } });
  const ids = new Map(all.map((category) => [category.slug, category.id])); // slug → database id

  // দ্বিতীয় ধাপ: সব category তৈরি হওয়ার পর ছোট category-কে তার বড় category-র সাথে জোড়া (parentId)
  for (const [slug, parentSlug] of parentOf) {
    const parentId = ids.get(parentSlug);
    if (!parentId) throw new Error(`Unknown parent category "${parentSlug}" for ${slug}`);
    await prisma.category.update({ where: { slug }, data: { parentId } });
  }
  return ids;
}

// ২) Product — প্রতিটার জন্য vendor → store → product (Tashfiq-এর schema অনুযায়ী)
async function seedProducts(categoryIds: Map<string, string>): Promise<Map<string, string>> {
  const newest = Date.now(); // "Just For You"-র প্রথম product-টা সবচেয়ে নতুন হবে
  const idMap = new Map<string, string>(); // seed-এর id ("p001") → database-এর id

  for (const item of products) {
    const storeSlug = toSlug(item.store);
    const vendor = await prisma.vendor.upsert({
      where: { slug: storeSlug },
      update: { displayName: item.store },
      create: { slug: storeSlug, displayName: item.store },
    });
    const store = await prisma.store.upsert({
      where: { vendorId_slug: { vendorId: vendor.id, slug: storeSlug } },
      update: { name: item.store, location: item.location },
      create: { vendorId: vendor.id, slug: storeSlug, name: item.store, location: item.location },
    });

    const categorySlug = item.subcategory ?? item.category; // ছোট category থাকলে product সেখানে বসে
    const categoryId = categoryIds.get(categorySlug);
    if (!categoryId) throw new Error(`Unknown category "${categorySlug}" for ${item.id}`);

    const rank = justForYouOrder.indexOf(item.id); // "Just For You"-তে কত নম্বরে
    const data = {
      title: item.title,
      image: item.image,
      imageBg: item.imageBg,
      price: item.price,
      originalPrice: item.originalPrice,
      rating: item.rating,
      reviews: item.reviews,
      sold: item.sold,
      stockQuantity: 100,
      isMall: item.isMall ?? false,
      freeDelivery: item.freeDelivery ?? false,
      categoryId,
      storeId: store.id,
      createdAt: new Date(newest - (rank + 1) * 60_000), // ক্রম ঠিক রাখতে প্রতিটা ১ মিনিট আগের
    };
    const product = await prisma.product.upsert({
      where: { storeId_slug: { storeId: store.id, slug: item.slug } },
      update: data,
      create: { id: item.id, slug: item.slug, ...data },
    });
    idMap.set(item.id, product.id);
  }
  return idMap;
}

// ৩) Campaign, তার product আর voucher
async function seedCampaigns(idMap: Map<string, string>, now: Date): Promise<{ campaigns: number; vouchers: number }> {
  const campaigns = buildCampaigns(products, now);
  const campaignIds = new Map<string, string>(); // slug → database id

  for (const { items, ...campaign } of campaigns) {
    const saved = await prisma.campaign.upsert({
      where: { slug: campaign.slug },
      update: { ...campaign, isActive: true }, // আবার seed করলে সময় আজকের হিসাবে নতুন হয়
      create: campaign,
    });
    campaignIds.set(campaign.slug, saved.id);

    await prisma.campaignProduct.deleteMany({ where: { campaignId: saved.id } }); // পুরনো list মুছে
    await prisma.campaignProduct.createMany({
      data: items.map((item, i) => ({
        campaignId: saved.id,
        productId: idMap.get(item.productId) ?? item.productId,
        dealPrice: item.dealPrice,
        stockLimit: item.stockLimit,
        soldCount: item.soldCount,
        sortOrder: i, // seed-এর ক্রমেই দেখাবে
      })),
    });
  }

  const vouchers = buildVouchers(campaigns, now);
  for (const { campaignSlug, ...voucher } of vouchers) {
    const data = { ...voucher, isActive: true, campaignId: campaignSlug ? (campaignIds.get(campaignSlug) ?? null) : null };
    await prisma.voucher.upsert({ where: { code: voucher.code }, update: data, create: data });
  }
  return { campaigns: campaigns.length, vouchers: vouchers.length };
}

async function main() {
  const now = new Date();
  const categoryIds = await seedCategories();
  const idMap = await seedProducts(categoryIds);
  const counts = await seedCampaigns(idMap, now);
  console.log(
    `Seed done: ${categoryIds.size} categories, ${idMap.size} products, ${counts.campaigns} campaigns, ${counts.vouchers} vouchers.`,
  );
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exitCode = 1;
  });
