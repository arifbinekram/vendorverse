import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import Breadcrumbs from "@/components/browse/Breadcrumbs";
import { getCategoryTree } from "@/lib/api";

export const metadata: Metadata = { title: "All Categories | VendorVerse" };

// /categories — সব বড় category, প্রতিটার ভেতরের ছোট category আর কয়টা product আছে
export default function CategoriesPage() {
  return (
    <Suspense fallback={<div className="page-container py-8 text-sm text-muted">Loading categories...</div>}>
      <CategoriesContent />
    </Suspense>
  );
}

async function CategoriesContent() {
  const categories = await getCategoryTree(); // database থেকে, বড়-ছোট সাজানো

  return (
    <div className="page-container py-5">
      <Breadcrumbs items={[{ label: "Categories" }]} />
      <h1 className="text-2xl font-bold tracking-tight">All Categories</h1>
      <p className="mt-1 text-sm text-muted">Pick a category to see its products, or jump straight to a sub-category.</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <section key={category.slug} className="flex flex-col rounded-xl border border-line bg-white p-4">
            {/* বড় category: ছবি, নাম, কয়টা product */}
            <Link href={`/category/${category.slug}`} className="group flex items-center gap-3">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-page">
                <Image src={category.icon} alt="" width={36} height={36} unoptimized />
              </span>
              <span>
                <span className="block font-bold group-hover:text-brand-700">{category.name}</span>
                <span className="text-xs text-muted">
                  {category.productCount} {category.productCount === 1 ? "product" : "products"}
                </span>
              </span>
            </Link>
            {category.description && <p className="mt-2 text-sm text-muted">{category.description}</p>}

            {/* ভেতরের ছোট category-গুলো */}
            {category.children.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {category.children.map((child) => (
                  <li key={child.slug}>
                    <Link
                      href={`/category/${child.slug}`}
                      className="inline-block rounded-full border border-line px-2.5 py-1 text-xs font-medium hover:border-brand-300 hover:text-brand-700"
                    >
                      {child.name} <span className="text-muted">({child.productCount})</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
