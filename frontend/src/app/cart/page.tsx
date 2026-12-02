"use client";

import Image from "next/image";
import Link from "next/link";

import { MAX_CART_ITEM_QUANTITY, useCart } from "@/components/cart/CartProvider";
import { formatPrice } from "@/lib/format";
import { calculateShippingFee } from "@/lib/marketplace";

export default function CartPage() {
  const { items, setQuantity, removeItem } = useCart();
  const subtotal = items.reduce((total, item) => total + item.product.price * item.quantity, 0);
  const shippingFee = calculateShippingFee(items.map((item) => item.product));

  return (
    <div className="page-container py-8">
      <h1 className="text-2xl font-bold">Your cart</h1>
      {items.length === 0 ? (
        <div className="mt-6 rounded-xl border border-line bg-white p-8 text-center">
          <p>Your cart is empty.</p>
          <Link href="/" className="mt-4 inline-block font-semibold text-brand-700 hover:underline">Continue shopping</Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-3">
            {items.map(({ product, quantity }) => (
              <article key={product.id} className="flex gap-4 rounded-xl border border-line bg-white p-4">
                <Link href={`/products/${product.slug}`} className="relative h-24 w-24 shrink-0 rounded-lg" style={{ background: product.imageBg }}>
                  <Image src={product.image} alt={product.title} fill unoptimized className="object-contain p-2" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/products/${product.slug}`} className="font-semibold hover:text-brand-700">{product.title}</Link>
                  <p className="mt-1 text-sm text-muted">{product.store}{product.vendor ? ` · ${product.vendor}` : ""}</p>
                  <p className="mt-2 font-bold text-accent-600">{formatPrice(product.price)}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <label className="text-sm" htmlFor={`quantity-${product.id}`}>Qty</label>
                    <button
                      type="button"
                      disabled={quantity <= 1}
                      onClick={() => setQuantity(product.id, quantity - 1)}
                      aria-label={`Decrease quantity for ${product.title}`}
                      className="rounded border border-line px-2 py-1 text-sm font-semibold hover:bg-page disabled:opacity-40"
                    >
                      -
                    </button>
                    <input
                      id={`quantity-${product.id}`}
                      type="number"
                      min={1}
                      max={Math.min(product.stockQuantity ?? MAX_CART_ITEM_QUANTITY, MAX_CART_ITEM_QUANTITY)}
                      value={quantity}
                      onChange={(event) => {
                        const raw = event.target.value;
                        if (!raw) return;
                        const parsed = Number(raw);
                        if (Number.isInteger(parsed) && parsed >= 1) {
                          setQuantity(product.id, parsed);
                        }
                      }}
                      className="w-16 rounded border border-line px-2 py-1 text-center"
                    />
                    <button
                      type="button"
                      disabled={quantity >= Math.min(product.stockQuantity ?? MAX_CART_ITEM_QUANTITY, MAX_CART_ITEM_QUANTITY)}
                      onClick={() => setQuantity(product.id, quantity + 1)}
                      aria-label={`Increase quantity for ${product.title}`}
                      className="rounded border border-line px-2 py-1 text-sm font-semibold hover:bg-page disabled:opacity-40"
                    >
                      +
                    </button>
                    <button type="button" onClick={() => removeItem(product.id)} className="ml-2 text-sm text-red-700 hover:underline">
                      Remove
                    </button>
                  </div>
                </div>
                <p className="hidden font-semibold sm:block">{formatPrice(product.price * quantity)}</p>
              </article>
            ))}
          </div>
          <aside className="h-fit rounded-xl border border-line bg-white p-5">
            <h2 className="font-bold">Order summary</h2>
            <div className="mt-4 flex justify-between text-sm">
              <span>Subtotal</span><span>{formatPrice(subtotal)}</span>
            </div>
            <div className="mt-2 flex justify-between text-sm">
              <span>Shipping</span><span>{shippingFee === 0 ? "Free" : formatPrice(shippingFee)}</span>
            </div>
            <div className="mt-4 flex justify-between border-t border-line pt-4 font-bold">
              <span>Total</span><span>{formatPrice(subtotal + shippingFee)}</span>
            </div>
            <p className="mt-2 text-xs text-muted">৳60 per store without free delivery. Final price and stock are verified at checkout.</p>
            <Link href="/checkout" className="mt-5 block rounded-lg bg-brand-600 px-4 py-3 text-center font-bold text-white hover:bg-brand-700">
              Continue to checkout
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
