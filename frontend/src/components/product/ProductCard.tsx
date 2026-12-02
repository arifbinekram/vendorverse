import Image from "next/image";
import Link from "next/link";

import AddToCartButton from "@/components/cart/AddToCartButton";
import { discountPercent, formatCount, formatPrice } from "@/lib/format";
import type { Product } from "@/types";

import RatingStars from "./RatingStars";

// Daraz-এর মতো product card: ছবি, নাম, দাম, পুরনো দাম, discount, rating
export default function ProductCard({ product }: { product: Product }) {
  const discount = discountPercent(product.price, product.originalPrice); // কত % ছাড়

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-line bg-white transition-shadow hover:shadow-lg hover:shadow-brand-900/10">
      <Link href={`/products/${product.slug}`} className="flex flex-1 flex-col">
        <div className="relative aspect-square" style={{ background: product.imageBg }}>
          <Image
            src={product.image}
            alt={product.title}
            fill
            unoptimized
            className="object-contain p-6 transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute left-2 top-2 flex flex-wrap gap-1">
            {product.isMall && (
              <span className="rounded bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold text-white">VV Mall</span>
            )}
            {product.freeDelivery && (
              <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                Free Delivery
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-1 flex-col px-2.5 pb-2.5 pt-2">
          <h3 className="line-clamp-2 min-h-[2.6em] text-[13px] leading-snug text-ink/90 group-hover:text-brand-700">
            {product.title}
          </h3>
          <p className="mt-1.5 text-base font-bold text-accent-500">{formatPrice(product.price)}</p>
          {discount > 0 && (
            <p className="flex gap-1.5 text-[11px]">
              <span className="text-muted line-through">{formatPrice(product.originalPrice)}</span>
              <span className="text-ink">-{discount}%</span>
            </p>
          )}
          <div className="mt-auto flex items-center gap-1 pt-1.5 text-[11px] text-muted">
            <RatingStars rating={product.rating} />
            <span>({formatCount(product.reviews)})</span>
            <span className="ml-auto truncate">{product.location}</span>
          </div>
        </div>
      </Link>
      <div className="px-2.5 pb-2.5">
        <AddToCartButton product={product} className="w-full" />
      </div>
    </article>
  );
}
