// Vira chatbot — database-এর data পড়া (শুধু server-এ চলে)।
// Frontend-এর prisma schema-য় শুধু chat-এর ২টা table আছে, তাই product/voucher/order backend API (API_URL) থেকে আনা হয় —
// backend আবার PostgreSQL থেকে পড়ে। এতে frontend/prisma/schema.prisma বড় করতে হয় না (ওটা বড় করলে db push-এ table মুছে যাওয়ার ঝুঁকি থাকে)।

import type { Product } from "@/types";

const API_URL = process.env.API_URL?.replace(/\/$/, "");
const TIMEOUT_MS = 6000;
const CACHE_MS = 60_000; // product list ১ মিনিট মনে রাখি — প্রতি message-এ database ধাক্কা দেয় না

export type VoucherInfo = {
  id: string;
  code: string;
  title: string;
  type: string;
  value: number;
  minSpend: number;
  maxDiscount: number | null;
  endsAt: string;
  status?: string;
  condition?: string;
};

export type CampaignInfo = {
  slug: string;
  name: string;
  title: string;
  subtitle: string;
  description: string;
  startsAt: string;
  endsAt: string;
  status?: string;
};

export type OrderInfo = {
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus?: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  trackingNumber: string | null;
  shippingCarrier: string | null;
  createdAt: string;
  items: { productTitle: string; quantity: number; unitPrice: number }[];
  statusHistory: { status: string; note: string | null; createdAt: string }[];
};

async function getJson<T>(path: string): Promise<T | null> {
  if (!API_URL) return null;
  try {
    const response = await fetch(`${API_URL}/api${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null; // backend বন্ধ থাকলে chat ভাঙে না — bot সাধারণ উত্তর দেয়
  }
}

let productCache: { at: number; items: Product[] } | null = null;

export async function getAllProducts(): Promise<Product[]> {
  if (productCache && Date.now() - productCache.at < CACHE_MS) return productCache.items;
  const items = await getJson<Product[]>("/products");
  if (!items) return productCache?.items ?? [];
  productCache = { at: Date.now(), items };
  return items;
}

export async function getLiveVouchers(): Promise<VoucherInfo[]> {
  return (await getJson<VoucherInfo[]>("/vouchers")) ?? [];
}

export async function getOpenCampaigns(): Promise<CampaignInfo[]> {
  return (await getJson<CampaignInfo[]>("/campaigns")) ?? [];
}

// order number + email দুটোই মিললে তবেই order দেখায় (অন্যের order যেন কেউ দেখতে না পারে)
export async function lookupGuestOrder(orderNumber: string, email: string): Promise<OrderInfo | null> {
  const query = new URLSearchParams({ orderNumber, email });
  return getJson<OrderInfo>(`/orders/lookup?${query.toString()}`);
}

export function backendConfigured(): boolean {
  return Boolean(API_URL);
}
