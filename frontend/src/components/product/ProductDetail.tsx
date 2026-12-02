"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useCart } from "@/components/cart/CartProvider";
import { marketplaceRequest } from "@/lib/marketplace";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/types";

export default function ProductDetail({ product }: { product: Product }) {
  const router = useRouter();
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [notice, setNotice] = useState("");
  const stock = product.stockQuantity ?? 99;

  async function addToWishlist() {
    try {
      await marketplaceRequest(`customers/me/wishlist/${encodeURIComponent(product.id)}`, { method: "POST" });
      setNotice("Added to your wishlist.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not update your wishlist.");
    }
  }

  function buyNow() {
    if (stock === 0) return;
    addItem(product, quantity);
    router.push("/checkout");
  }

  return (
    <div className="page-container py-8">
      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-muted">
        <Link href="/" className="hover:text-brand-700">Home</Link>
        <span className="px-2">/</span>
        <span>{product.category}</span>
        <span className="px-2">/</span>
        <span className="text-ink">{product.title}</span>
      </nav>
      <section className="grid gap-8 rounded-2xl border border-line bg-white p-5 shadow-sm md:grid-cols-2 md:p-8">
        <div className="relative aspect-square overflow-hidden rounded-xl" style={{ background: product.imageBg }}>
          <Image src={product.image} alt={product.title} fill unoptimized className="object-contain p-8" />
        </div>
        <div className="flex flex-col">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">
            {product.store}{product.vendor ? ` · ${product.vendor}` : ""}
          </p>
          <h1 className="mt-2 text-2xl font-bold md:text-3xl">{product.title}</h1>
          <div className="mt-3 text-sm text-muted">
            {product.rating.toFixed(1)} ★ · {product.reviews.toLocaleString()} ratings
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-accent-600">{formatPrice(product.price)}</span>
            {product.originalPrice > product.price && (
              <span className="text-muted line-through">{formatPrice(product.originalPrice)}</span>
            )}
          </div>
          <p className={`mt-4 text-sm ${stock > 0 ? "text-emerald-700" : "text-red-700"}`}>
            {stock > 0 ? `${stock} available` : "Currently out of stock"}
          </p>
          {product.freeDelivery && <p className="mt-1 text-sm text-emerald-700">Free delivery</p>}
          <div className="mt-6 flex items-center gap-3">
            <label htmlFor="quantity" className="text-sm font-medium">Quantity</label>
            <input
              id="quantity"
              type="number"
              min={1}
              max={Math.max(stock, 1)}
              value={quantity}
              onChange={(event) => setQuantity(Math.min(Math.max(1, Number(event.target.value)), Math.max(stock, 1)))}
              className="w-20 rounded-lg border border-line px-3 py-2"
            />
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={stock === 0}
              onClick={() => {
                addItem(product, quantity);
                setNotice(`${quantity} item${quantity === 1 ? "" : "s"} added to your cart.`);
              }}
              className="rounded-lg bg-accent-500 px-5 py-3 font-bold text-white hover:bg-accent-600 disabled:bg-muted"
            >
              Add to cart
            </button>
            <button
              type="button"
              disabled={stock === 0}
              onClick={buyNow}
              className="rounded-lg border border-accent-500 px-5 py-3 font-semibold text-accent-600 hover:bg-accent-50 disabled:opacity-50"
            >
              Buy now
            </button>
            <button
              type="button"
              onClick={addToWishlist}
              className="rounded-lg border border-brand-600 px-5 py-3 font-semibold text-brand-700 hover:bg-brand-50"
            >
              ♡ Wishlist
            </button>
            <Link href="/cart" className="rounded-lg border border-line px-5 py-3 font-semibold hover:bg-page">
              View cart
            </Link>
          </div>
          {notice && <p role="status" className="mt-4 text-sm text-brand-700">{notice}</p>}
          <div className="mt-8 border-t border-line pt-5 text-sm text-muted">
            <p>Seller location: {product.location}</p>
            <p className="mt-2">Cash on delivery is available at checkout.</p>
            <p className="mt-2">Stock is verified again when you place the order.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
