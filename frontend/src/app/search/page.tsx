import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import Breadcrumbs from "@/components/browse/Breadcrumbs";
import ProductBrowser from "@/components/browse/ProductBrowser";
import { browseProducts } from "@/lib/api";
import { parseBrowseParams } from "@/lib/browse";

export const metadata: Metadata = { title: "Search | VendorVerse" };

// /search?q=watch — header-এর search bar এখানে পাঠায়
// URL-এর লেখা শুধু request এলে জানা যায়, তাই Suspense-এর ভেতরে পড়ি
export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <Suspense fallback={<div className="page-container py-8 text-sm text-muted">Searching...</div>}>
      <SearchContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SearchContent({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const params = parseBrowseParams(await searchParams); // URL → পরিষ্কার filter
  const result = await browseProducts(params); // database থেকে মিলে যাওয়া product

  return (
    <div className="page-container py-5">
      <Breadcrumbs items={[{ label: "Search" }]} />
      <h1 className="mb-4 text-2xl font-bold tracking-tight">
        {params.q ? (
          <>
            Results for <span className="text-brand-700">&ldquo;{params.q}&rdquo;</span>
          </>
        ) : (
          "All products"
        )}
      </h1>
      <ProductBrowser
        basePath="/search"
        params={params}
        result={result}
        defaultSort={params.q ? "best-match" : "best-selling"}
        showCategoryFilter
        emptyState={
          <>
            <p className="font-semibold">No products match {params.q ? <>&ldquo;{params.q}&rdquo;</> : "these filters"}.</p>
            <p className="mt-1 text-sm text-muted">
              Check the spelling, try a shorter word, or{" "}
              <Link href="/categories" className="font-semibold text-brand-700 hover:underline">
                browse all categories
              </Link>
              .
            </p>
          </>
        }
      />
    </div>
  );
}
