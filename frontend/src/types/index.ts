// VendorVerse frontend-এর shared TypeScript type — এক জায়গায় রাখলে সব component একই "আকার" মেনে চলে

// একটা product-এর তথ্য (পরে backend API ঠিক এই আকারে data পাঠাবে)
export type Product = {
  id: string; // product-এর unique id, যেমন "p001"
  slug: string; // URL-এ ব্যবহারের নাম, যেমন "airbeat-pro-anc-wireless-earbuds"
  title: string; // product-এর পুরো নাম
  image: string; // ছবির path (এখন mock SVG, পরে আসল ছবির URL)
  imageBg: string; // ছবির পেছনের হালকা রং (CSS background)
  price: number; // এখনকার দাম (৳)
  originalPrice: number; // আগের দাম (৳) — কেটে দেখানো হয়
  rating: number; // গড় rating, 0 থেকে 5
  reviews: number; // কতজন rating দিয়েছে
  sold: number; // মোট কতগুলো বিক্রি হয়েছে
  category: string; // কোন category-র (slug)
  categoryName?: string; // দেখানোর জন্য category নাম
  store: string; // কোন seller-এর দোকান
  storeDescription?: string | null;
  storeLogoUrl?: string | null;
  vendor?: string; // দোকানটির মালিক vendor
  storeId?: string;
  location: string; // seller কোন শহর থেকে পাঠায়
  stockQuantity?: number; // available catalog stock
  isMall?: boolean; // VV Mall (official brand) হলে true
  freeDelivery?: boolean; // free delivery থাকলে true
  isFlashSale?: boolean;
  soldPercent?: number;
  brand?: string | null;
  description?: string | null;
  images?: string[];
  specifications?: Record<string, string> | null;
  warranty?: string | null;
  returnDays?: number;
  regularPrice?: number; // campaign ছাড়া সাধারণ দাম (campaign চললে price = campaign-এর দাম)
  campaign?: ProductCampaign | null; // এখন কোন campaign-এর দামে বিক্রি হচ্ছে (না হলে null)
};

// product যে campaign-এর দামে বিক্রি হচ্ছে (product page-এর badge-এ দেখায়)
export type ProductCampaign = {
  slug: string; // /campaign/{slug}
  name: string; // যেমন "12.12 Grand Sale"
  endsAt: string; // কখন শেষ (ISO সময়)
};

// Flash Sale-এর product = সাধারণ product + flash stock-এর কত % বিক্রি হয়েছে
export type FlashSaleProduct = Product & {
  soldPercent: number; // 0–100, progress bar-এর জন্য
};

// Product details page-এর পূর্ণ তথ্য + সম্পর্কিত product তালিকা
export type ProductDetail = Product & {
  relatedProducts: Product[];
};

// Category menu বা tile-এর একটা ঘর
export type Category = {
  slug: string; // URL-এর নাম, যেমন "electronic-devices"
  name: string; // দেখানোর নাম
  icon: string; // ছোট ছবির path
};

// Hero carousel-এর একটা banner slide
export type Banner = {
  id: string; // slide-এর id
  tag: string; // উপরের ছোট লেখা, যেমন "BIGGEST SHOPPING FESTIVAL"
  title: string; // বড় হলুদ লেখা, যেমন "11.11"
  subtitle: string; // বড় সাদা লেখা, যেমন "MEGA SALE"
  description: string; // নিচের এক লাইনের বর্ণনা
  cta: string; // button-এর লেখা
  href: string; // button চাপলে কোথায় যাবে
  background: string; // slide-এর CSS gradient
  images: string[]; // ডান পাশে সাজানো ছবিগুলো (প্রথমটা সবচেয়ে বড়)
};

// ==================== Marketing Campaign ====================

// campaign-এর অবস্থা (backend সময় দেখে হিসাব করে পাঠায়)
export type CampaignStatus = "UPCOMING" | "LIVE" | "ENDED" | "OFF";
export type CampaignType = "MEGA_SALE" | "FLASH_SALE" | "THEME_WEEK";

// একটা campaign (banner-এর লেখা, সময়, অবস্থা)
export type Campaign = {
  id: string;
  slug: string; // URL: /campaign/{slug}
  name: string;
  type: CampaignType;
  tag: string;
  title: string;
  subtitle: string;
  description: string;
  ctaLabel: string;
  background: string;
  images: string[];
  startsAt: string; // ISO সময়
  endsAt: string;
  isActive: boolean;
  showOnHome: boolean;
  sortOrder: number;
  status: CampaignStatus;
  productCount?: number; // list-এ থাকে
  voucherCount?: number;
};

// campaign-এর product: দাম = campaign-এর দাম, সাথে stock আর বিক্রির হিসাব
export type CampaignProduct = FlashSaleProduct & {
  regularPrice: number; // campaign ছাড়া দাম
  stockLimit: number;
  soldCount: number;
};

export type VoucherType = "AMOUNT_OFF" | "PERCENT_OFF" | "FREE_SHIPPING";
export type VoucherStatus = "UPCOMING" | "LIVE" | "ENDED" | "OFF" | "SOLD_OUT";

// একটা voucher
export type Voucher = {
  id: string;
  code: string; // checkout-এ লেখার code
  title: string; // যেমন "৳150 OFF"
  type: VoucherType;
  value: number;
  minSpend: number;
  maxDiscount: number | null;
  totalQuantity: number;
  claimedCount: number;
  usedCount: number;
  remaining: number; // আর কতজন collect করতে পারবে
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  showOnHome: boolean;
  campaignId: string | null;
  campaign: { slug: string; name: string } | null;
  status: VoucherStatus;
  condition: string; // যেমন "Min. spend ৳1,499"
};

// homepage-এর Flash Sale: চলমান flash campaign (না থাকলে null) আর তার product
export type FlashSaleData = {
  campaign: Campaign | null;
  products: FlashSaleProduct[];
};

// campaign page-এর সব data
export type CampaignDetail = {
  campaign: Campaign;
  products: CampaignProduct[];
  vouchers: Voucher[];
};

// VV Coins check-in-এর অবস্থা
export type CoinStatus = {
  streak: number; // টানা কত দিন
  checkedInToday: boolean;
  balance: number; // মোট coin
  rewards: number[]; // ৭ দিনের coin
  nextReward: number; // পরের check-in-এ কত
};

// ==================== Search / Category / New Arrivals ====================

// /categories page-এর একটা বড় category, তার ভেতরের ছোট category-সহ
export type CategoryNode = {
  slug: string;
  name: string;
  icon: string;
  description: string | null;
  productCount: number; // নিজের + ছোটগুলোর product
  children: { slug: string; name: string; icon: string; productCount: number }[];
};

// /category/[slug] page-এর উপরের অংশ
export type CategoryDetail = {
  slug: string;
  name: string;
  icon: string;
  description: string | null;
  parent: { slug: string; name: string } | null; // বড় category (breadcrumb-এর জন্য)
  children: { slug: string; name: string; icon: string }[]; // ছোট category-র chip
};

// product list কোন ক্রমে সাজাবে
export type BrowseSort = "best-match" | "price-asc" | "price-desc" | "newest" | "top-rated" | "best-selling";

// search/category page-এর filter (URL-এর ?q=...&sort=... থেকে)
export type BrowseParams = {
  q?: string;
  category?: string;
  sort?: BrowseSort;
  minPrice?: number;
  maxPrice?: number;
  mall?: "1"; // শুধু VV Mall
  freeDelivery?: "1"; // শুধু free delivery
  limit?: number;
};

// backend-এর উত্তর: মিলে যাওয়া product, কোন category-তে কয়টা, আর দামের সীমা
export type BrowseResult = {
  total: number;
  products: Product[];
  categories: { slug: string; name: string; count: number }[];
  priceRange: { min: number; max: number } | null;
};

// ==================== Checkout-এর হিসাব (Marketing Campaign) ====================

// checkout page-এর summary: campaign দাম, delivery, voucher-এর ছাড়, মোট
export type CheckoutQuote = {
  lines: (
    | { productId: string; available: false }
    | {
        productId: string;
        available: true;
        title: string;
        quantity: number;
        unitPrice: number; // এখনকার দাম (campaign থাকলে campaign-এর দাম)
        regularPrice: number; // campaign ছাড়া দাম
        lineTotal: number;
        campaignName: string | null; // কোন campaign-এর দাম পেল
        inStock: boolean;
      }
  )[];
  subtotal: number;
  shippingFee: number;
  discount: number; // voucher-এর ছাড়
  total: number;
  voucher: { code: string; title: string; discount: number } | null; // ঠিক থাকলে
  voucherError: string | null; // ভুল হলে কারণ
};
