import type { Metadata } from "next";
import { Suspense } from "react";

import Breadcrumbs from "@/components/browse/Breadcrumbs";
import ProductCard from "@/components/product/ProductCard";
import { browseProducts } from "@/lib/api";

export const metadata: Metadata = { title: "New Arrivals | VendorVerse" };

const NEWEST_COUNT = 24; // সবচেয়ে নতুন কয়টা product দেখাবে

// /new-arrivals — seller-রা সবশেষে যে product যোগ করেছে (admin নতুন product দিলে সবার আগে এখানে আসে)
export default function NewArrivalsPage() {
  return (
    <Suspense fallback={<div className="page-container py-8 text-sm text-muted">Loading new arrivals...</div>}>
      <NewArrivalsContent />
    </Suspense>
  );
}

async function NewArrivalsContent() {
  const { products } = await browseProducts({ sort: "newest", limit: NEWEST_COUNT }); // নতুনটা আগে

  return (
    <div className="page-container py-5">
      <Breadcrumbs items={[{ label: "New Arrivals" }]} />
      <h1 className="text-2xl font-bold tracking-tight">New Arrivals</h1>
      <p className="mt-1 text-sm text-muted">The latest {NEWEST_COUNT} products added by our sellers, newest first.</p>

      {products.length > 0 ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <p className="mt-5 text-sm text-muted">No products yet.</p>
      )}
    </div>
  );
}
