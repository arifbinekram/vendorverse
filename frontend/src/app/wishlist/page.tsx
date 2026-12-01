"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import AddToCartButton from "@/components/cart/AddToCartButton";
import { formatPrice } from "@/lib/format";
import { marketplaceRequest, type WishlistProduct } from "@/lib/marketplace";

export default function WishlistPage() {
  const [products, setProducts] = useState<WishlistProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    marketplaceRequest<WishlistProduct[]>("customers/me/wishlist")
      .then((result) => {
        if (active) setProducts(result);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Could not load your wishlist.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function remove(productId: string) {
    try {
      await marketplaceRequest(`customers/me/wishlist/${encodeURIComponent(productId)}`, { method: "DELETE" });
      setProducts((current) => current.filter((product) => product.id !== productId));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not remove that item.");
    }
  }

  return (
    <div className="page-container py-8">
      <h1 className="text-2xl font-bold">Your wishlist</h1>
      {loading && <p className="mt-4 text-muted">Loading wishlist...</p>}
      {!loading && error && <div className="mt-4 rounded-lg bg-white p-5"><p role="alert">{error}</p><Link href="/login" className="mt-2 inline-block text-brand-700 underline">Sign in</Link></div>}
      {!loading && !error && products.length === 0 && <p className="mt-4 text-muted">Your wishlist is empty.</p>}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {products.map((product) => (
          <article key={product.id} className="flex flex-col overflow-hidden rounded-xl border border-line bg-white">
            <Link href={`/products/${product.slug}`} className="block flex-1">
              <div className="relative aspect-square" style={{ background: product.imageBg }}>
                <Image src={product.image} alt={product.title} fill unoptimized className="object-contain p-5" />
              </div>
              <div className="p-3"><h2 className="line-clamp-2 min-h-10 text-sm">{product.title}</h2><p className="mt-2 font-bold text-accent-600">{formatPrice(product.price)}</p></div>
            </Link>
            <div className="px-3 pb-2">
              <AddToCartButton product={product} className="w-full" />
            </div>
            <button type="button" onClick={() => remove(product.id)} className="w-full border-t border-line px-3 py-2 text-sm text-red-700 hover:bg-red-50">Remove</button>
          </article>
        ))}
      </div>
    </div>
  );
}
