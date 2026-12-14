import type { Product } from "@/types";

export const ORDER_REFRESH_INTERVAL_MS = 30_000;

export type OrderItem = {
  id: string;
  productId: string;
  productTitle: string;
  productImage: string;
  storeName: string;
  unitPrice: number;
  quantity: number;
};

export type Order = {
  id: string;
  orderNumber: string;
  customerId?: string | null;
  recipient: string;
  lookupEmail?: string;
  phone: string;
  addressLine: string;
  city: string;
  postalCode: string | null;
  latitude: number | null;
  longitude: number | null;
  subtotal: number;
  shippingFee: number;
  discount: number; // Marketing Campaign (Arif): voucher-এর ছাড়
  voucherCode: string | null; // Marketing Campaign (Arif)
  total: number;
  paymentMethod: "COD" | "ONLINE";
  status: "PENDING" | "CONFIRMED" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED";
  trackingNumber: string | null;
  shippingCarrier: string | null;
  items: OrderItem[];
  statusHistory: { id: string; status: Order["status"]; note: string | null; createdAt: string }[];
  createdAt: string;
  customer?: { name: string; email: string };
  tracking?: { riderName: string | null; locationUpdatedAt: string | null; endedAt: string | null } | null; // admin list only
};

export type Coordinate = { latitude: number; longitude: number };

export type CourierFix = Coordinate & {
  accuracy: number | null;
  heading: number | null;
  speed: number | null; // metres per second
  updatedAt: string;
};

export type LiveLocation = {
  orderNumber: string;
  status: Order["status"];
  destination: Coordinate | null;
  riderName: string | null;
  courier: CourierFix | null;
};

export type LiveSource =
  | { kind: "guest"; email: string }
  | { kind: "customer" }
  | { kind: "admin"; token: string };

export type Customer = { id: string; name: string; email: string; createdAt: string };

export type SavedAddress = {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  addressLine: string;
  city: string;
  postalCode: string | null;
  latitude: number | null;
  longitude: number | null;
  isDefault: boolean;
};

export async function marketplaceRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api/market/${path}`, {
    cache: "no-store",
    ...init,
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });
  const body: unknown = await response.json();
  if (!response.ok) {
    const message = body && typeof body === "object" && "message" in body
      ? (body as { message?: string | string[] }).message
      : undefined;
    throw new Error(Array.isArray(message) ? message.join(" ") : message ?? "The request could not be completed.");
  }
  return body as T;
}

export type WishlistProduct = Product;

export function calculateShippingFee(products: Product[]): number {
  const chargeableStores = new Set(
    products
      .filter((product) => !product.freeDelivery)
      .map((product) => product.storeId ?? `${product.vendor ?? ""}:${product.store}`),
  );
  return chargeableStores.size * 60;
}
