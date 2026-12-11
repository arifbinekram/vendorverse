// Data layer: page আর component শুধু এই function-গুলো ডাকে, data কোথা থেকে আসে তা জানে না।
// সব data এখন NestJS backend (port 4000) থেকে আসে, আর backend আনে PostgreSQL database থেকে।
// code-এর ভেতরে কোনো sample data নেই — admin কিছু বদলালে page refresh করলেই নতুন data দেখা যায়।
// (এই function-গুলো server-এ চলে; browser থেকে backend-এ যেতে হলে lib/backend.ts দেখো)

import { connection } from "next/server";

import type {
  Banner,
  BrowseParams,
  BrowseResult,
  Campaign,
  CampaignDetail,
  Category,
  CategoryDetail,
  CategoryNode,
  FlashSaleData,
  Product,
  ProductDetail,
  Voucher,
} from "@/types";

const API_URL = process.env.API_URL?.replace(/\/$/, ""); // যেমন http://localhost:4000 (frontend/.env.local থেকে)

// backend-এর URL ঠিক করা; না থাকলে পরিষ্কার error
async function apiUrl(path: string): Promise<string> {
  await connection(); // build-এর সময় এখানে থামে — data শুধু user-এর request এলে আনা হয়, তাই build-এ API_URL লাগে না
  if (!API_URL) throw new Error("API_URL is not set. Add API_URL=http://localhost:4000 to frontend/.env.local");
  return `${API_URL}/api${path}`;
}

// backend থেকে JSON আনা — cache: "no-store" মানে প্রতিবার database-এর নতুন data
async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(await apiUrl(path), { cache: "no-store" });
  if (!response.ok) throw new Error(`Backend request failed: ${path} (${response.status} ${response.statusText})`);
  return (await response.json()) as T;
}

// campaign → banner slide-এর আকার (HeroCarousel আগের মতোই কাজ করে)
function toBanner(campaign: Campaign): Banner {
  return {
    id: campaign.slug,
    tag: campaign.tag,
    title: campaign.title,
    subtitle: campaign.subtitle,
    description: campaign.description,
    cta: campaign.ctaLabel,
    href: `/campaign/${campaign.slug}`, // banner চাপলে campaign page
    background: campaign.background,
    images: campaign.images,
  };
}

// Hero carousel-এর banner = এখন চলমান campaign-গুলো
export async function getBanners(): Promise<Banner[]> {
  const campaigns = await getJson<Campaign[]>("/campaigns?placement=home");
  return campaigns.map(toBanner);
}

// বাম পাশের category menu
export async function getSidebarCategories(): Promise<Category[]> {
  return getJson<Category[]>("/categories?placement=sidebar");
}

// "Categories" অংশের tile-গুলো
export async function getCategoryTiles(): Promise<Category[]> {
  return getJson<Category[]>("/categories?placement=tiles");
}

// Flash Sale: চলমান flash campaign + তার product (না চললে campaign = null)
export async function getFlashSale(): Promise<FlashSaleData> {
  return getJson<FlashSaleData>("/campaigns/current/flash-sale");
}

// "Just For You"-র সব product (নতুনটা আগে) — Tashfiq-এর product API
export async function getJustForYouProducts(): Promise<Product[]> {
  return getJson<Product[]>("/products");
}

// homepage-এর ডান পাশের card-এর voucher
export async function getHomeVouchers(): Promise<Voucher[]> {
  return getJson<Voucher[]>("/vouchers?placement=home");
}

// /vouchers page: চলমান সব voucher
export async function getLiveVouchers(): Promise<Voucher[]> {
  return getJson<Voucher[]>("/vouchers");
}

// /campaigns page: চলমান + আসন্ন campaign
export async function getOpenCampaigns(): Promise<Campaign[]> {
  return getJson<Campaign[]>("/campaigns");
}

// একটা campaign-এর page-এর data; না থাকলে null (page তখন "not found" দেখায়)
export async function getCampaign(slug: string): Promise<CampaignDetail | null> {
  const response = await fetch(await apiUrl(`/campaigns/${encodeURIComponent(slug)}`), { cache: "no-store" });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Backend request failed: campaign ${slug} (${response.status})`);
  return (await response.json()) as CampaignDetail;
}

// নির্দিষ্ট slug-এর একটা product ও তার related product আনে
export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  const response = await fetch(await apiUrl(`/products/${encodeURIComponent(slug)}`), { cache: "no-store" });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Backend request failed: product ${slug} (${response.status} ${response.statusText})`);
  return (await response.json()) as ProductDetail;
}

// ==================== Search / Category / New Arrivals ====================

// search, category আর New Arrivals page-এর product list (filter আর sort URL থেকে আসে)
export async function browseProducts(params: BrowseParams): Promise<BrowseResult> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(key, String(value)); // খালি filter পাঠাই না
  }
  return getJson<BrowseResult>(`/browse?${query.toString()}`);
}

// /categories page: সব category, বড়-ছোট সাজানো
export async function getCategoryTree(): Promise<CategoryNode[]> {
  return getJson<CategoryNode[]>("/categories/tree");
}

// একটা category-র তথ্য; না থাকলে null (page তখন "not found" দেখায়)
export async function getCategory(slug: string): Promise<CategoryDetail | null> {
  const response = await fetch(await apiUrl(`/categories/${encodeURIComponent(slug)}`), { cache: "no-store" });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Backend request failed: category ${slug} (${response.status})`);
  return (await response.json()) as CategoryDetail;
}
