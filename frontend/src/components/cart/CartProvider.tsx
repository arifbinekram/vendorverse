"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";

import type { Product } from "@/types";

export type CartItem = { product: Product; quantity: number };

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  addItem: (product: Product, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
};

export const MAX_CART_ITEM_QUANTITY = 20;
const STORAGE_KEY = "vendorverse-cart";
const serverSnapshot: CartItem[] = [];
const listeners = new Set<() => void>();
let snapshot: CartItem[] | undefined;
const CartContext = createContext<CartContextValue | null>(null);

function isCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<CartItem>;
  const product = candidate.product;
  return Boolean(product &&
    typeof product.id === "string" &&
    typeof product.slug === "string" &&
    typeof product.title === "string" &&
    typeof product.image === "string" &&
    typeof product.imageBg === "string" &&
    Number.isInteger(product.price) && product.price > 0 &&
    Number.isInteger(product.originalPrice) && product.originalPrice > 0 &&
    typeof product.category === "string" &&
    typeof product.store === "string" &&
    typeof product.location === "string" &&
    Number.isFinite(product.rating) &&
    Number.isInteger(product.reviews) &&
    Number.isInteger(product.sold) &&
    Number.isInteger(candidate.quantity) &&
    (candidate.quantity ?? 0) > 0 &&
    (candidate.quantity ?? 0) <= MAX_CART_ITEM_QUANTITY);
}

function getSnapshot(): CartItem[] {
  if (typeof window === "undefined") return serverSnapshot;
  if (snapshot) return snapshot;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : [];
    snapshot = Array.isArray(parsed) ? parsed.filter(isCartItem) : [];
  } catch (error) {
    console.error("Could not read the saved shopping cart.", error);
    snapshot = [];
  }
  return snapshot;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    snapshot = undefined;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function commit(next: CartItem[]) {
  snapshot = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    console.error("Could not persist the shopping cart in this browser.", error);
  }
  for (const listener of listeners) listener();
}

function updateCart(update: (current: CartItem[]) => CartItem[]) {
  commit(update(getSnapshot()));
}

export function CartProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(subscribe, getSnapshot, () => serverSnapshot);

  const addItem = useCallback((product: Product, quantity = 1) => {
    if (!Number.isFinite(quantity)) return;
    const cleanQuantity = Math.trunc(quantity);
    if (cleanQuantity < 1) return;
    updateCart((current) => {
      const existing = current.find((item) => item.product.id === product.id);
      const max = Math.min(product.stockQuantity ?? MAX_CART_ITEM_QUANTITY, MAX_CART_ITEM_QUANTITY);
      const nextQuantity = Math.min((existing?.quantity ?? 0) + cleanQuantity, max);
      if (nextQuantity < 1) return current;
      if (existing) {
        return current.map((item) => item.product.id === product.id
          ? { product, quantity: nextQuantity }
          : item);
      }
      return [...current, { product, quantity: Math.min(cleanQuantity, max) }];
    });
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    if (!Number.isFinite(quantity)) return;
    const cleanQuantity = Math.trunc(quantity);
    updateCart((current) => current.flatMap((item) => {
      if (item.product.id !== productId) return [item];
      if (cleanQuantity < 1) return [];
      const max = Math.min(item.product.stockQuantity ?? MAX_CART_ITEM_QUANTITY, MAX_CART_ITEM_QUANTITY);
      return [{ ...item, quantity: Math.min(cleanQuantity, max) }];
    }));
  }, []);

  const removeItem = useCallback((productId: string) => {
    updateCart((current) => current.filter((item) => item.product.id !== productId));
  }, []);
  const clearCart = useCallback(() => commit([]), []);
  const value = useMemo(() => ({
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    addItem,
    setQuantity,
    removeItem,
    clearCart,
  }), [items, addItem, setQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider.");
  return context;
}
