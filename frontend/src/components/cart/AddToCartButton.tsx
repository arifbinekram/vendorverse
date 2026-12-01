"use client";

import { useState } from "react";

import type { Product } from "@/types";

import { useCart } from "./CartProvider";

export default function AddToCartButton({
  product,
  className = "",
}: {
  product: Product;
  className?: string;
}) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  function addToCart() {
    if (product.stockQuantity === 0) return;
    addItem(product);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  }

  return (
    <button
      type="button"
      disabled={product.stockQuantity === 0}
      onClick={addToCart}
      className={`rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-muted ${className}`}
      aria-live="polite"
    >
      {product.stockQuantity === 0 ? "Out of stock" : added ? "Added to cart" : "Add to cart"}
    </button>
  );
}
