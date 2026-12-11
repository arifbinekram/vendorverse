"use client";

import {
  Check,
  ChevronRight,
  Heart,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Store,
  Truck,
  Zap,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import CampaignPriceTag from "@/components/campaign/CampaignPriceTag"; // Marketing Campaign (Arif)
import { MAX_CART_ITEM_QUANTITY, useCart } from "@/components/cart/CartProvider";
import ProductCard from "@/components/product/ProductCard";
import RatingStars from "@/components/product/RatingStars";
import { discountPercent, formatCount, formatPrice } from "@/lib/format";
import { marketplaceRequest, type WishlistProduct } from "@/lib/marketplace";
import type { Product, ProductDetail } from "@/types";

type TabKey = "description" | "specifications" | "reviews" | "questions";
type Notice = { text: string; tone?: "info" | "error"; href?: string; linkLabel?: string };

const FALLBACK_IMAGE = "/images/mock/package.svg";

export default function ProductDetailsView({ product }: { product: ProductDetail }) {
  const router = useRouter();
  const { items, addItem } = useCart();
  const gallery = Array.from(new Set([product.image, ...(product.images ?? [])].filter(Boolean)));
  const [activeImage, setActiveImage] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [quantity, setQuantity] = useState(1);
  const [city, setCity] = useState("Dhaka");
  const [wishlisted, setWishlisted] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [tab, setTab] = useState<TabKey>("description");
  const [questionText, setQuestionText] = useState("");

  useEffect(() => {
    let active = true;
    marketplaceRequest<WishlistProduct[]>("customers/me/wishlist")
      .then((wishlistItems) => {
        if (active) {
          setWishlisted(wishlistItems.some((item) => item.id === product.id));
        }
      })
      .catch(() => {
        // Guest or expired session: leave wishlist unmarked without surfacing an error.
      });
    return () => {
      active = false;
    };
  }, [product.id]);

  const discount = discountPercent(product.price, product.originalPrice);
  const hasStockField = typeof product.stockQuantity === "number";
  const stockCount = product.stockQuantity ?? 0;
  const inStock = hasStockField ? stockCount > 0 : true;
  const maxQuantity = hasStockField
    ? Math.max(1, Math.min(MAX_CART_ITEM_QUANTITY, stockCount))
    : 10;
  const returnDays = product.returnDays ?? 14;
  const categoryLabel = product.categoryName ?? product.category;

  const selectedSrc = gallery[activeImage] ?? product.image ?? FALLBACK_IMAGE;
  const mainSrc = failedImages[selectedSrc] ? FALLBACK_IMAGE : selectedSrc;

  function toCartProduct(): Product {
    const copy = { ...product } as Partial<ProductDetail>;
    delete copy.relatedProducts;
    return copy as Product;
  }

  const specRows: [string, string][] = [
    ...(product.brand ? ([["Brand", product.brand]] as [string, string][]) : []),
    ["Category", categoryLabel],
    ["Store", product.store],
    ...(product.vendor ? ([["Vendor", product.vendor]] as [string, string][]) : []),
    ["Ships From", product.location],
    ["Availability", hasStockField ? (inStock ? `${stockCount} in stock` : "Out of stock") : "In stock"],
    ["Return Policy", `${returnDays} days easy return`],
    ...(product.warranty ? ([["Warranty", product.warranty]] as [string, string][]) : []),
    ...Object.entries(product.specifications ?? {}),
  ];

  async function handleShare() {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        setNotice({ text: "Product link copied to clipboard." });
        return;
      }
    } catch {
      // Fallback notice below if clipboard access is blocked
    }
    setNotice({ text: "Copy the page URL from your browser address bar to share this product." });
  }

  async function handleToggleWishlist() {
    if (wishlistBusy) return;
    setWishlistBusy(true);
    try {
      if (wishlisted) {
        await marketplaceRequest(`customers/me/wishlist/${encodeURIComponent(product.id)}`, {
          method: "DELETE",
        });
        setWishlisted(false);
        setNotice({ text: "Removed from your wishlist." });
      } else {
        await marketplaceRequest(`customers/me/wishlist/${encodeURIComponent(product.id)}`, {
          method: "POST",
        });
        setWishlisted(true);
        setNotice({
          text: "Saved to your wishlist.",
          href: "/wishlist",
          linkLabel: "View wishlist",
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not update your wishlist.";
      const needsAuth =
        message.includes("Sign in") || message.includes("session has expired");
      setNotice({
        text: needsAuth ? "Sign in to save items to your wishlist." : message,
        tone: "error",
        ...(needsAuth ? { href: "/login", linkLabel: "Sign in" } : {}),
      });
    } finally {
      setWishlistBusy(false);
    }
  }

  function handleAddToCart() {
    if (!inStock) return;
    const existingQty = items.find((item) => item.product.id === product.id)?.quantity ?? 0;
    const maxAllowed = Math.min(
      product.stockQuantity ?? MAX_CART_ITEM_QUANTITY,
      MAX_CART_ITEM_QUANTITY,
    );
    if (existingQty >= maxAllowed) {
      setNotice({
        text: `You already have the maximum (${maxAllowed}) of "${product.title}" in your cart.`,
        tone: "error",
        href: "/cart",
        linkLabel: "View cart",
      });
      return;
    }
    const addedCount = Math.min(quantity, maxAllowed - existingQty);
    addItem(toCartProduct(), quantity);
    setNotice({
      text: `Added ${addedCount} × "${product.title}" to your cart.`,
      href: "/cart",
      linkLabel: "View cart",
    });
  }

  function handleBuyNow() {
    if (!inStock) return;
    addItem(toCartProduct(), quantity);
    router.push("/checkout");
  }

  return (
    <div className="page-container space-y-6 py-6">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand-600">
          Home
        </Link>
        <ChevronRight size={14} aria-hidden="true" />
        <span className="capitalize">{categoryLabel}</span>
        <ChevronRight size={14} aria-hidden="true" />
        <span className="line-clamp-1 font-medium text-ink">{product.title}</span>
      </nav>

      {/* Main 3-column product section */}
      <section className="grid gap-5 rounded-xl border border-line bg-white p-4 shadow-sm sm:p-6 lg:grid-cols-12">
        {/* Left: Image gallery */}
        <div className="lg:col-span-4">
          <div
            className="relative aspect-square overflow-hidden rounded-xl border border-line"
            style={{ background: product.imageBg || "#f4f3f8" }}
          >
            <Image
              src={mainSrc}
              alt={product.title}
              fill
              unoptimized
              sizes="(max-width: 1024px) 100vw, 33vw"
              className="object-contain p-6"
              onError={() => setFailedImages((prev) => ({ ...prev, [selectedSrc]: true }))}
            />

            <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
              {discount > 0 && (
                <span className="rounded bg-accent-500 px-2 py-0.5 text-xs font-bold text-white">
                  -{discount}%
                </span>
              )}
              {product.isMall && (
                <span className="rounded bg-brand-600 px-2 py-0.5 text-xs font-bold text-white">
                  VV Mall
                </span>
              )}
              {product.isFlashSale && (
                <span className="inline-flex items-center gap-1 rounded bg-amber-400 px-2 py-0.5 text-xs font-bold text-ink">
                  <Zap size={12} aria-hidden="true" />
                  Flash Sale
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={wishlistBusy}
              onClick={() => void handleToggleWishlist()}
              aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
              aria-pressed={wishlisted}
              className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white/95 shadow-sm transition hover:scale-105 disabled:cursor-wait disabled:opacity-60 ${
                wishlisted ? "text-rose-500" : "text-muted"
              }`}
            >
              <Heart size={18} fill={wishlisted ? "currentColor" : "none"} />
            </button>
          </div>

          {gallery.length > 1 && (
            <div className="mt-3 grid grid-cols-5 gap-2">
              {gallery.map((img, index) => {
                const thumbSrc = failedImages[img] ? FALLBACK_IMAGE : img;
                return (
                  <button
                    key={`${img}-${index}`}
                    type="button"
                    onClick={() => setActiveImage(index)}
                    aria-label={`View image ${index + 1}`}
                    className={`relative aspect-square overflow-hidden rounded-lg border bg-page transition ${
                      activeImage === index
                        ? "border-brand-600 ring-2 ring-brand-200"
                        : "border-line hover:border-brand-300"
                    }`}
                  >
                    <Image
                      src={thumbSrc}
                      alt=""
                      fill
                      unoptimized
                      sizes="80px"
                      className="object-contain p-1.5"
                      onError={() => setFailedImages((prev) => ({ ...prev, [img]: true }))}
                    />
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-3 flex items-center justify-between text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck size={14} className="text-emerald-600" aria-hidden="true" />
              Verified catalog listing
            </span>
            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline"
            >
              <Share2 size={13} aria-hidden="true" />
              Share
            </button>
          </div>
        </div>

        {/* Middle: Title, Price, Stock, Actions */}
        <div className="flex flex-col lg:col-span-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
            {product.brand ? `${product.brand} · ` : ""}
            {categoryLabel}
          </p>

          <h1 className="mt-1 text-xl font-bold leading-snug text-ink sm:text-2xl">{product.title}</h1>

          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-muted">
            <RatingStars rating={product.rating} size={14} />
            <span className="font-semibold text-ink">{product.rating.toFixed(1)}</span>
            <button
              type="button"
              onClick={() => setTab("reviews")}
              className="text-brand-600 hover:underline"
            >
              {formatCount(product.reviews)} ratings
            </button>
            <span>·</span>
            <span>{formatCount(product.sold)} sold</span>
          </div>

          {/* Price block */}
          <div className="mt-4 rounded-xl border border-line bg-page p-4">
            {product.campaign && <CampaignPriceTag campaign={product.campaign} price={product.price} regularPrice={product.regularPrice} />}
            <div className="flex flex-wrap items-baseline gap-2.5">
              <span className="text-2xl font-extrabold text-accent-500 sm:text-3xl">
                {formatPrice(product.price)}
              </span>
              {discount > 0 && (
                <>
                  <span className="text-sm text-muted line-through">
                    {formatPrice(product.originalPrice)}
                  </span>
                  <span className="rounded bg-accent-100 px-2 py-0.5 text-xs font-bold text-accent-600">
                    -{discount}% OFF
                  </span>
                </>
              )}
            </div>

            {product.freeDelivery && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                <Truck size={13} aria-hidden="true" />
                Free Delivery eligible
              </p>
            )}

            {product.isFlashSale && typeof product.soldPercent === "number" && (
              <div className="mt-3">
                <div className="mb-1 flex justify-between text-[11px] font-medium text-accent-600">
                  <span>Flash Sale Progress</span>
                  <span>{product.soldPercent}% claimed</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-accent-100" aria-hidden="true">
                  <div
                    className="h-full rounded-full bg-accent-500"
                    style={{ width: `${Math.min(100, Math.max(0, product.soldPercent))}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Quantity & Stock */}
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <span className="text-sm font-medium text-ink">Quantity</span>
            <div className="inline-flex items-center rounded-lg border border-line bg-white">
              <button
                type="button"
                disabled={!inStock || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="p-2 text-ink hover:bg-page disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus size={15} />
              </button>
              <span className="min-w-10 text-center text-sm font-semibold">{inStock ? quantity : 0}</span>
              <button
                type="button"
                disabled={!inStock || quantity >= maxQuantity}
                onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                aria-label="Increase quantity"
                className="p-2 text-ink hover:bg-page disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus size={15} />
              </button>
            </div>
            <span className={`text-xs font-semibold ${inStock ? "text-emerald-700" : "text-rose-600"}`}>
              {hasStockField ? (inStock ? `${stockCount} pieces available` : "Out of stock") : "In stock"}
            </span>
          </div>

          {/* Primary Actions */}
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={!inStock}
              onClick={handleBuyNow}
              className="rounded-lg bg-brand-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Buy Now
            </button>
            <button
              type="button"
              disabled={!inStock}
              onClick={handleAddToCart}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-accent-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingCart size={16} aria-hidden="true" />
              Add to Cart
            </button>
          </div>

          {notice && (
            <div
              role={notice.tone === "error" ? "alert" : "status"}
              className={`mt-4 flex items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                notice.tone === "error"
                  ? "border-rose-200 bg-rose-50 text-rose-900"
                  : "border-brand-200 bg-brand-50 text-brand-900"
              }`}
            >
              <span className="inline-flex flex-wrap items-center gap-1.5">
                {notice.tone !== "error" && (
                  <Check
                    size={14}
                    className="shrink-0 text-brand-600"
                    aria-hidden="true"
                  />
                )}
                <span>{notice.text}</span>
                {notice.href && notice.linkLabel && (
                  <Link href={notice.href} className="font-bold underline hover:opacity-80">
                    {notice.linkLabel}
                  </Link>
                )}
              </span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Dismiss notice"
                className="text-sm font-bold hover:opacity-80"
              >
                ×
              </button>
            </div>
          )}
        </div>

        {/* Right: Delivery & Seller card */}
        <aside className="space-y-4 rounded-xl border border-line bg-page p-4 text-xs lg:col-span-3">
          <div>
            <p className="font-bold uppercase tracking-wide text-muted">Delivery & Services</p>
            <div className="mt-2.5 flex items-center justify-between border-b border-line pb-2.5">
              <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                <MapPin size={14} className="text-brand-600" aria-hidden="true" />
                Deliver to {city}
              </span>
              <button
                type="button"
                onClick={() => setCity((c) => (c === "Dhaka" ? "Chattogram" : "Dhaka"))}
                className="font-semibold text-brand-600 hover:underline"
              >
                Change
              </button>
            </div>

            <div className="mt-3 space-y-2.5 text-ink">
              <div className="flex items-start justify-between gap-2">
                <div className="flex gap-2">
                  <Truck size={15} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Standard Delivery</p>
                    <p className="text-muted">2–4 days to {city}</p>
                  </div>
                </div>
                <span className="font-bold">{product.freeDelivery ? "Free" : "৳60"}</span>
              </div>

              <div className="flex items-start gap-2">
                <RotateCcw size={15} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
                <div>
                  <p className="font-semibold">{returnDays}-day easy returns</p>
                  <p className="text-muted">Return eligible items within {returnDays} days</p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <ShieldCheck size={15} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Warranty</p>
                  <p className="text-muted">{product.warranty || "Standard seller coverage"}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-line pt-4">
            <p className="font-bold uppercase tracking-wide text-muted">Sold by</p>
            <div className="mt-2 flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                <Store size={16} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink">{product.store}</p>
                <p className="text-muted">
                  {product.vendor ? `Vendor: ${product.vendor}` : "Verified VendorVerse seller"}
                </p>
              </div>
            </div>
            <p className="mt-2 text-muted">Ships from {product.location}</p>
            {product.storeDescription && (
              <p className="mt-1.5 text-muted">{product.storeDescription}</p>
            )}
          </div>
        </aside>
      </section>

      {/* Tabs: Description / Specifications / Reviews / Q&A */}
      <section className="overflow-hidden rounded-xl border border-line bg-white shadow-sm">
        <div className="flex gap-6 overflow-x-auto border-b border-line px-6" role="tablist">
          {(
            [
              ["description", "Description"],
              ["specifications", "Specifications"],
              ["reviews", `Reviews (${formatCount(product.reviews)})`],
              ["questions", "Q&A"],
            ] as [TabKey, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`whitespace-nowrap border-b-2 py-3.5 text-sm font-semibold transition ${
                tab === key
                  ? "border-brand-600 text-brand-600"
                  : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-6 text-sm leading-relaxed text-ink">
          {tab === "description" && (
            <div className="space-y-3">
              <h2 className="text-base font-bold">Product details</h2>
              <p className="whitespace-pre-line text-ink/90">
                {product.description?.trim() ||
                  `${product.title} is listed under ${categoryLabel} by ${product.store} (${product.location}).`}
              </p>
            </div>
          )}

          {tab === "specifications" && (
            <div>
              <h2 className="mb-3 text-base font-bold">Specifications</h2>
              <dl className="divide-y divide-line rounded-lg border border-line">
                {specRows.map(([label, value]) => (
                  <div key={label} className="grid grid-cols-3 gap-4 px-4 py-2.5 text-sm">
                    <dt className="text-muted">{label}</dt>
                    <dd className="col-span-2 font-medium text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {tab === "reviews" && (
            <div className="space-y-3">
              <h2 className="text-base font-bold">Customer reviews</h2>
              <div className="flex items-center gap-4 rounded-lg bg-page p-4">
                <span className="text-3xl font-extrabold text-ink">{product.rating.toFixed(1)}</span>
                <div>
                  <RatingStars rating={product.rating} size={16} />
                  <p className="mt-1 text-xs text-muted">
                    Based on {formatCount(product.reviews)} ratings
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted">
                Individual customer review comments will appear here once the reviews & orders module is connected.
              </p>
            </div>
          )}

          {tab === "questions" && (
            <div className="space-y-3">
              <h2 className="text-base font-bold">Questions &amp; Answers</h2>
              <p className="text-xs text-muted">
                Persistent buyer Q&amp;A will connect once user accounts are added. You can also ask{" "}
                <Link href="/help" className="font-semibold text-brand-600 hover:underline">
                  Vira AI Support
                </Link>{" "}
                for general help.
              </p>
              <form
                className="flex gap-2 pt-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!questionText.trim()) return;
                  setNotice({ text: "Question noted locally (persistent Q&A backend coming in a later phase)." });
                  setQuestionText("");
                }}
              >
                <input
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="Ask a question about this product..."
                  className="flex-1 rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700"
                >
                  Ask
                </button>
              </form>
            </div>
          )}
        </div>
      </section>

      {/* Related products */}
      {product.relatedProducts.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl font-bold tracking-tight">Related Products</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {product.relatedProducts.map((related) => (
              <ProductCard key={related.id} product={related} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}