// Marketing campaign আর voucher-এর শুরুর data (seed)।
// তারিখগুলো seed চালানোর সময় থেকে হিসাব হয়, তাই যেদিনই `npm run db:seed` চালাও, campaign-গুলো ঠিক সময়ে থাকবে।

import { flashSaleItems, justForYouOrder, type SeedProduct } from "./products";

// campaign-এর একটা product: কোন product, campaign-এ কত দাম, কতগুলো রাখা, কতগুলো বিক্রি
export type SeedCampaignItem = {
  productId: string;
  dealPrice: number;
  stockLimit: number;
  soldCount: number;
};

// একটা campaign-এর seed (Campaign table-এর column + তার product-গুলো)
export type SeedCampaign = {
  slug: string;
  name: string;
  type: "MEGA_SALE" | "FLASH_SALE" | "THEME_WEEK";
  tag: string;
  title: string;
  subtitle: string;
  description: string;
  ctaLabel: string;
  background: string;
  images: string[];
  startsAt: Date;
  endsAt: Date;
  showOnHome: boolean;
  sortOrder: number;
  items: SeedCampaignItem[];
};

// একটা voucher-এর seed (campaignSlug দিয়ে কোন campaign-এর তা বোঝায়)
export type SeedVoucher = {
  code: string;
  title: string;
  type: "AMOUNT_OFF" | "PERCENT_OFF" | "FREE_SHIPPING";
  value: number;
  minSpend: number;
  maxDiscount: number | null;
  totalQuantity: number;
  showOnHome: boolean;
  startsAt: Date;
  endsAt: Date;
  campaignSlug: string | null;
};

// দিনের শুরু (রাত 12:00) — laptop-এর নিজের সময় অনুযায়ী
function startOfDay(date: Date): Date {
  const day = new Date(date); // কপি, আসলটা বদলাবে না
  day.setHours(0, 0, 0, 0);
  return day;
}

// দিনের শেষ (রাত 11:59:59)
function endOfDay(date: Date): Date {
  const day = new Date(date);
  day.setHours(23, 59, 59, 0);
  return day;
}

// কয়েক দিন আগে/পরে (days ঋণাত্মক হলে আগে)
function addDays(date: Date, days: number): Date {
  const day = new Date(date);
  day.setDate(day.getDate() + days);
  return day;
}

// % ছাড় দিয়ে campaign-এর দাম: 1799 টাকায় 15% ছাড় → 1529
function dealPrice(price: number, percentOff: number): number {
  return Math.max(1, Math.round((price * (100 - percentOff)) / 100));
}

// product-এর list থেকে campaign item বানানো (প্রথম limit-টা নেয়)
function itemsFor(list: SeedProduct[], percentOff: number, limit = 12): SeedCampaignItem[] {
  return list.slice(0, limit).map((product) => ({
    productId: product.id,
    dealPrice: dealPrice(product.price, percentOff),
    stockLimit: 200, // প্রতিটা product-এর ২০০টা campaign stock
    soldCount: 0, // শুরুতে campaign-এ কিছু বিক্রি হয়নি
  }));
}

// banner-এর রং আর ছবি (homepage-এর আগের ৪টা banner থেকে নেওয়া)
const looks = {
  mega: {
    background:
      "radial-gradient(circle at 80% 45%, #ff8a3d 0%, rgba(255,138,61,0) 40%), linear-gradient(115deg, #2a0b63 0%, #5b21b6 52%, #b4237a 100%)",
    images: [
      "/images/mock/mobile-phone.svg",
      "/images/mock/headphone.svg",
      "/images/mock/running-shoe.svg",
      "/images/mock/wrapped-gift.svg",
      "/images/mock/shopping-bags.svg",
    ],
  },
  electronics: {
    background:
      "radial-gradient(circle at 78% 40%, #38bdf8 0%, rgba(56,189,248,0) 42%), linear-gradient(115deg, #0b1b3f 0%, #1e3a8a 55%, #6d28d9 100%)",
    images: [
      "/images/mock/laptop.svg",
      "/images/mock/television.svg",
      "/images/mock/video-game.svg",
      "/images/mock/headphone.svg",
      "/images/mock/package.svg",
    ],
  },
  grocery: {
    background:
      "radial-gradient(circle at 80% 45%, #a3e635 0%, rgba(163,230,53,0) 42%), linear-gradient(115deg, #064e3b 0%, #0e7a6e 55%, #15a34a 100%)",
    images: [
      "/images/mock/basket.svg",
      "/images/mock/mango.svg",
      "/images/mock/carrot.svg",
      "/images/mock/egg.svg",
      "/images/mock/delivery-truck.svg",
    ],
  },
  mall: {
    background:
      "radial-gradient(circle at 80% 45%, #f472b6 0%, rgba(244,114,182,0) 42%), linear-gradient(115deg, #1b0742 0%, #3b0f86 55%, #db2777 100%)",
    images: [
      "/images/mock/lotion-bottle.svg",
      "/images/mock/lipstick.svg",
      "/images/mock/handbag.svg",
      "/images/mock/sparkles.svg",
      "/images/mock/shopping-bags.svg",
    ],
  },
  flash: {
    background:
      "radial-gradient(circle at 80% 45%, #fde047 0%, rgba(253,224,71,0) 40%), linear-gradient(115deg, #7c2d12 0%, #ea580c 55%, #f59e0b 100%)",
    images: [
      "/images/mock/headphone.svg",
      "/images/mock/watch.svg",
      "/images/mock/backpack.svg",
      "/images/mock/sunglasses.svg",
      "/images/mock/battery.svg",
    ],
  },
  newYear: {
    background:
      "radial-gradient(circle at 80% 45%, #facc15 0%, rgba(250,204,21,0) 40%), linear-gradient(115deg, #0f172a 0%, #1e3a8a 55%, #7c3aed 100%)",
    images: [
      "/images/mock/sparkles.svg",
      "/images/mock/wrapped-gift.svg",
      "/images/mock/ticket.svg",
      "/images/mock/shopping-bags.svg",
      "/images/mock/ring.svg",
    ],
  },
};

// সব campaign: ৪টা চলমান (banner-এ দেখায়), ১টা Flash Sale, ১টা আসন্ন, ১টা শেষ হয়ে যাওয়া
export function buildCampaigns(products: SeedProduct[], now: Date): SeedCampaign[] {
  const today = startOfDay(now); // আজকের রাত 12:00
  const year = now.getFullYear(); // এই বছর
  const byId = new Map(products.map((product) => [product.id, product])); // id → product
  const ordered = justForYouOrder.map((id) => byId.get(id)).filter((p): p is SeedProduct => Boolean(p)); // সুন্দর ক্রমে
  const electronics = ordered.filter((p) =>
    ["electronic-devices", "electronic-accessories", "tv-home-appliances"].includes(p.category),
  );
  const groceries = ordered.filter((p) => p.category === "groceries");
  const mall = ordered.filter((p) => p.isMall);

  return [
    {
      slug: "12-12-grand-sale",
      name: "12.12 Grand Sale",
      type: "MEGA_SALE",
      tag: "EARLY ACCESS · LIVE NOW",
      title: "12.12",
      subtitle: "GRAND SALE",
      description: "Up to 70% OFF · Extra vouchers · Free delivery",
      ctaLabel: "Shop Now",
      ...looks.mega,
      startsAt: addDays(today, -1), // গতকাল শুরু
      endsAt: endOfDay(addDays(today, 11)), // ১১ দিন পর শেষ
      showOnHome: true,
      sortOrder: 1,
      items: itemsFor(ordered, 15),
    },
    {
      slug: "electronics-week",
      name: "Electronics Week",
      type: "THEME_WEEK",
      tag: "ELECTRONICS WEEK",
      title: "60%",
      subtitle: "OFF GADGETS",
      description: "Laptops · Smart TVs · Gaming · 0% EMI on select banks",
      ctaLabel: "Explore Deals",
      ...looks.electronics,
      startsAt: addDays(today, -2),
      endsAt: endOfDay(addDays(today, 5)),
      showOnHome: true,
      sortOrder: 2,
      items: itemsFor(electronics, 12),
    },
    {
      slug: "fresh-grocery-days",
      name: "Fresh Grocery Days",
      type: "THEME_WEEK",
      tag: "FRESH EVERY MORNING",
      title: "GROCERY",
      subtitle: "IN 2 HOURS",
      description: "Rice · Fruits · Vegetables · delivered inside Dhaka",
      ctaLabel: "Order Now",
      ...looks.grocery,
      startsAt: addDays(today, -1),
      endsAt: endOfDay(addDays(today, 7)),
      showOnHome: true,
      sortOrder: 3,
      items: itemsFor(groceries, 8),
    },
    {
      slug: "vv-mall-brand-days",
      name: "VV Mall Brand Days",
      type: "THEME_WEEK",
      tag: "VV MALL · 100% AUTHENTIC",
      title: "BRANDS",
      subtitle: "YOU TRUST",
      description: "Official stores · 14-day free returns · Brand warranty",
      ctaLabel: "Visit VV Mall",
      ...looks.mall,
      startsAt: addDays(today, -3),
      endsAt: endOfDay(addDays(today, 9)),
      showOnHome: true,
      sortOrder: 4,
      items: itemsFor(mall, 10),
    },
    {
      slug: "flash-sale",
      name: "Flash Sale",
      type: "FLASH_SALE",
      tag: "FLASH SALE · LIMITED STOCK",
      title: "FLASH",
      subtitle: "SALE",
      description: "Big discounts for a short time · Limited stock",
      ctaLabel: "Shop Flash Sale",
      ...looks.flash,
      startsAt: new Date(now.getTime() - 60 * 60 * 1000), // ১ ঘণ্টা আগে শুরু
      endsAt: endOfDay(addDays(today, 1)), // কাল রাত 11:59-এ শেষ — countdown এটাই দেখায়
      showOnHome: false, // banner-এ নয়, homepage-এর Flash Sale অংশে দেখায়
      sortOrder: 0,
      items: flashSaleItems.map((item) => ({
        productId: item.productId,
        dealPrice: byId.get(item.productId)?.price ?? 1, // Flash Sale-এ product-এর এখনকার দামই
        stockLimit: 100, // ১০০টা flash stock
        soldCount: item.soldPercent, // ১০০-এর মধ্যে কতগুলো বিক্রি = progress bar-এর %
      })),
    },
    {
      slug: "new-year-sale",
      name: "New Year Sale",
      type: "MEGA_SALE",
      tag: "COMING SOON",
      title: "1.1",
      subtitle: "NEW YEAR SALE",
      description: "Start the new year with up to 80% OFF",
      ctaLabel: "See Deals",
      ...looks.newYear,
      startsAt: new Date(year + 1, 0, 1), // পরের বছরের ১ জানুয়ারি — তাই এখন "Upcoming"
      endsAt: endOfDay(new Date(year + 1, 0, 3)),
      showOnHome: true, // শুরু হলে নিজে থেকেই banner-এ আসবে
      sortOrder: 5,
      items: itemsFor(ordered.slice(12), 25, 8),
    },
    {
      slug: "11-11-mega-sale",
      name: "11.11 Mega Sale",
      type: "MEGA_SALE",
      tag: "BIGGEST SHOPPING FESTIVAL",
      title: "11.11",
      subtitle: "MEGA SALE",
      description: "Up to 80% OFF · Free Delivery · Extra Vouchers",
      ctaLabel: "Shop Now",
      ...looks.mega,
      startsAt: new Date(year, 10, 11), // ১১ নভেম্বর — তাই এখন "Ended"
      endsAt: endOfDay(new Date(year, 10, 13)),
      showOnHome: true,
      sortOrder: 6,
      items: itemsFor(ordered.slice(20), 20, 8),
    },
  ];
}

// সব voucher — বেশিরভাগ কোনো campaign-এর সাথে যুক্ত, তাই campaign-এর সময়ই voucher-এর সময়
export function buildVouchers(campaigns: SeedCampaign[], now: Date): SeedVoucher[] {
  const today = startOfDay(now);
  const bySlug = new Map(campaigns.map((campaign) => [campaign.slug, campaign]));

  // campaign-এর শুরু/শেষ সময় আর slug একসাথে
  const sameTimeAs = (slug: string) => {
    const campaign = bySlug.get(slug);
    if (!campaign) throw new Error(`Unknown campaign ${slug}`);
    return { startsAt: campaign.startsAt, endsAt: campaign.endsAt, campaignSlug: slug };
  };

  return [
    { code: "SAVE150", title: "৳150 OFF", type: "AMOUNT_OFF", value: 150, minSpend: 1499, maxDiscount: null, totalQuantity: 500, showOnHome: true, ...sameTimeAs("12-12-grand-sale") },
    {
      code: "FREESHIP",
      title: "Free Shipping",
      type: "FREE_SHIPPING",
      value: 0,
      minSpend: 499,
      maxDiscount: null,
      totalQuantity: 1000,
      showOnHome: true,
      startsAt: addDays(today, -1),
      endsAt: endOfDay(addDays(today, 30)),
      campaignSlug: null, // সব product-এ চলে
    },
    { code: "TECH10", title: "10% OFF Gadgets", type: "PERCENT_OFF", value: 10, minSpend: 5000, maxDiscount: 1000, totalQuantity: 300, showOnHome: false, ...sameTimeAs("electronics-week") },
    { code: "FRESH50", title: "৳50 OFF Groceries", type: "AMOUNT_OFF", value: 50, minSpend: 699, maxDiscount: null, totalQuantity: 400, showOnHome: false, ...sameTimeAs("fresh-grocery-days") },
    { code: "MALL300", title: "৳300 OFF VV Mall", type: "AMOUNT_OFF", value: 300, minSpend: 3000, maxDiscount: null, totalQuantity: 200, showOnHome: false, ...sameTimeAs("vv-mall-brand-days") },
    { code: "NEWYEAR25", title: "25% OFF", type: "PERCENT_OFF", value: 25, minSpend: 2000, maxDiscount: 500, totalQuantity: 500, showOnHome: false, ...sameTimeAs("new-year-sale") },
    { code: "ELEVEN11", title: "৳111 OFF", type: "AMOUNT_OFF", value: 111, minSpend: 1111, maxDiscount: null, totalQuantity: 1111, showOnHome: false, ...sameTimeAs("11-11-mega-sale") },
  ];
}
