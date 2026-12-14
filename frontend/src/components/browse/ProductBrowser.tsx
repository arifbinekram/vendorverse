import Link from "next/link";
import type { ReactNode } from "react";

import ProductCard from "@/components/product/ProductCard";
import { buildHref, SORT_OPTIONS } from "@/lib/browse";
import { formatPrice } from "@/lib/format";
import type { BrowseParams, BrowseResult, BrowseSort } from "@/types";

type ProductBrowserProps = {
  basePath: string; // এই page-এর path, যেমন "/search" বা "/category/smartphones"
  params: BrowseParams; // এখনকার filter (URL থেকে)
  result: BrowseResult; // backend-এর উত্তর
  defaultSort: BrowseSort; // কিছু বাছা না থাকলে কোন sort
  showCategoryFilter?: boolean; // search page-এ category দিয়ে ছাঁটাই করা যায়
  emptyState?: ReactNode; // কিছু না পেলে কী দেখাবে
};

// Search আর category page-এর মূল অংশ: বামে filter, ডানে sort আর product grid।
// সব filter সাধারণ link বা form — URL বদলায়, page আবার database থেকে data আনে (JavaScript লাগে না)
export default function ProductBrowser({
  basePath,
  params,
  result,
  defaultSort,
  showCategoryFilter = false,
  emptyState,
}: ProductBrowserProps) {
  const activeSort = params.sort ?? defaultSort;
  const sorts = SORT_OPTIONS.filter((option) => option.value !== "best-match" || params.q); // Best Match শুধু search-এ
  const hasFilters = Boolean(params.minPrice !== undefined || params.maxPrice !== undefined || params.mall || params.freeDelivery || (showCategoryFilter && params.category));

  const filters = (
    <Filters basePath={basePath} params={params} result={result} showCategoryFilter={showCategoryFilter} hasFilters={hasFilters} />
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[230px_1fr]">
      {/* বড় screen-এ filter সবসময় বামে; ছোট screen-এ "Filters" চাপলে খোলে */}
      <aside className="hidden h-fit rounded-xl border border-line bg-white p-4 lg:block">{filters}</aside>
      <details className="rounded-xl border border-line bg-white p-4 lg:hidden">
        <summary className="cursor-pointer text-sm font-bold">Filters{hasFilters ? " (on)" : ""}</summary>
        <div className="mt-3">{filters}</div>
      </details>

      <section>
        {/* উপরে: কয়টা পাওয়া গেল + sort */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3">
          <p className="text-sm">
            <b>{result.total}</b> {result.total === 1 ? "item" : "items"} found
            {result.total > result.products.length && <span className="text-muted"> · showing first {result.products.length}</span>}
          </p>
          <nav aria-label="Sort products" className="flex flex-wrap gap-1.5">
            {sorts.map((option) => (
              <Link
                key={option.value}
                href={buildHref(basePath, params, { sort: option.value })}
                aria-current={option.value === activeSort ? "true" : undefined}
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                  option.value === activeSort
                    ? "border-brand-600 bg-brand-600 text-white"
                    : "border-line text-ink hover:border-brand-300 hover:text-brand-700"
                }`}
              >
                {option.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* product grid, অথবা কিছু না পেলে বার্তা */}
        {result.products.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
            {result.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-line bg-white p-10 text-center">
            {emptyState ?? <p className="font-semibold">No products match these filters.</p>}
            {hasFilters && (
              <Link href={buildHref(basePath, { q: params.q, sort: params.sort })} className="mt-3 inline-block text-sm font-semibold text-brand-700 hover:underline">
                Clear all filters
              </Link>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

// বাম পাশের filter: category, দাম, VV Mall / Free Delivery
function Filters({
  basePath,
  params,
  result,
  showCategoryFilter,
  hasFilters,
}: Pick<ProductBrowserProps, "basePath" | "params" | "result"> & { showCategoryFilter: boolean; hasFilters: boolean }) {
  return (
    <div className="space-y-5 text-sm">
      {/* Category — শুধু search page-এ */}
      {showCategoryFilter && (result.categories.length > 0 || params.category) && (
        <div>
          <h2 className="mb-2 font-bold">Category</h2>
          <ul className="space-y-1">
            <li>
              <Link
                href={buildHref(basePath, params, { category: undefined })}
                className={!params.category ? "font-semibold text-brand-700" : "text-ink hover:text-brand-700"}
              >
                All categories
              </Link>
            </li>
            {result.categories.map((category) => (
              <li key={category.slug}>
                <Link
                  href={buildHref(basePath, params, { category: category.slug })}
                  className={params.category === category.slug ? "font-semibold text-brand-700" : "text-ink hover:text-brand-700"}
                >
                  {category.name} <span className="text-muted">({category.count})</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* দাম — form জমা দিলে URL-এ minPrice/maxPrice বসে */}
      <form action={basePath} method="get">
        <h2 className="mb-2 font-bold">Price (৳)</h2>
        {/* বাকি filter যেন হারিয়ে না যায় */}
        {params.q && <input type="hidden" name="q" value={params.q} />}
        {showCategoryFilter && params.category && <input type="hidden" name="category" value={params.category} />}
        {params.sort && <input type="hidden" name="sort" value={params.sort} />}
        {params.mall && <input type="hidden" name="mall" value="1" />}
        {params.freeDelivery && <input type="hidden" name="freeDelivery" value="1" />}
        <div className="flex items-center gap-2">
          <input
            name="minPrice"
            type="number"
            min={0}
            inputMode="numeric"
            defaultValue={params.minPrice}
            placeholder={result.priceRange ? String(result.priceRange.min) : "Min"}
            aria-label="Minimum price"
            className="w-full rounded-lg border border-line px-2 py-1.5"
          />
          <span aria-hidden="true">–</span>
          <input
            name="maxPrice"
            type="number"
            min={0}
            inputMode="numeric"
            defaultValue={params.maxPrice}
            placeholder={result.priceRange ? String(result.priceRange.max) : "Max"}
            aria-label="Maximum price"
            className="w-full rounded-lg border border-line px-2 py-1.5"
          />
        </div>
        {result.priceRange && (
          <p className="mt-1 text-xs text-muted">
            From {formatPrice(result.priceRange.min)} to {formatPrice(result.priceRange.max)}
          </p>
        )}
        <button type="submit" className="mt-2 w-full rounded-lg bg-brand-600 py-1.5 font-semibold text-white hover:bg-brand-700">
          Apply
        </button>
      </form>

      {/* Service — চাপলে চালু/বন্ধ */}
      <div>
        <h2 className="mb-2 font-bold">Service</h2>
        <ToggleLink href={buildHref(basePath, params, { mall: params.mall ? undefined : "1" })} on={Boolean(params.mall)} label="VV Mall (official brands)" />
        <ToggleLink
          href={buildHref(basePath, params, { freeDelivery: params.freeDelivery ? undefined : "1" })}
          on={Boolean(params.freeDelivery)}
          label="Free Delivery"
        />
      </div>

      {hasFilters && (
        <Link href={buildHref(basePath, { q: params.q, sort: params.sort })} className="block font-semibold text-brand-700 hover:underline">
          Clear all filters
        </Link>
      )}
    </div>
  );
}

// checkbox-এর মতো দেখতে link (চাপলে filter চালু বা বন্ধ)
function ToggleLink({ href, on, label }: { href: string; on: boolean; label: string }) {
  return (
    <Link href={href} role="checkbox" aria-checked={on} className="mb-1.5 flex items-center gap-2 hover:text-brand-700">
      <span
        aria-hidden="true"
        className={`grid h-4 w-4 place-items-center rounded border text-[10px] font-bold ${on ? "border-brand-600 bg-brand-600 text-white" : "border-line"}`}
      >
        {on ? "✓" : ""}
      </span>
      {label}
    </Link>
  );
}
