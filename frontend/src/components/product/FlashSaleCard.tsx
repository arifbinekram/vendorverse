import Image from "next/image";
import Link from "next/link";

import AddToCartButton from "@/components/cart/AddToCartButton";
import { discountPercent, formatCount, formatPrice } from "@/lib/format";
import type { FlashSaleProduct } from "@/types";

// Flash Sale-এর card: সাধারণ card-এর মতো, কিন্তু rating-এর জায়গায় "কত বিক্রি হলো"-র কমলা bar
export default function FlashSaleCard({ product }: { product: FlashSaleProduct }) {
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
          {discount > 0 && (
            <span className="absolute right-2 top-2 rounded bg-accent-500 px-1.5 py-0.5 text-[11px] font-bold text-white">
              -{discount}%
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col px-2.5 pb-3 pt-2">
          <h3 className="line-clamp-2 min-h-[2.6em] text-[13px] leading-snug text-ink/90 group-hover:text-brand-700">
            {product.title}
          </h3>
          <p className="mt-1.5 text-base font-bold text-accent-500">{formatPrice(product.price)}</p>
          <p className="text-[11px] text-muted line-through">{formatPrice(product.originalPrice)}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-accent-100" aria-hidden="true">
            <div className="h-full rounded-full bg-accent-500" style={{ width: `${product.soldPercent}%` }} />
          </div>
          <p className="mt-1 text-[11px] text-muted">{formatCount(product.sold)} sold</p>
        </div>
      </Link>
      <div className="px-2.5 pb-2.5">
        <AddToCartButton product={product} className="w-full" />
      </div>
    </article>
  );
}
