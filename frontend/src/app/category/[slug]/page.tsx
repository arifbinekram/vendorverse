import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import Breadcrumbs from "@/components/browse/Breadcrumbs";
import ProductBrowser from "@/components/browse/ProductBrowser";
import { browseProducts, getCategory } from "@/lib/api";
import { parseBrowseParams } from "@/lib/browse";

// /category/electronic-devices — homepage-এর বাম menu আর "Categories" tile এখানে আনে।
// বড় category-তে তার ছোট category-গুলোর product-ও দেখায়
export default function CategoryPage({ params, searchParams }: PageProps<"/category/[slug]">) {
  return (
    <Suspense fallback={<div className="page-container py-8 text-sm text-muted">Loading category...</div>}>
      <CategoryContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CategoryContent({ params, searchParams }: Pick<PageProps<"/category/[slug]">, "params" | "searchParams">) {
  const { slug } = await params; // URL থেকে category-র slug
  const filters = parseBrowseParams(await searchParams); // sort, দাম, VV Mall ...
  const query = { ...filters, q: undefined, category: undefined }; // এই page-এ search-এর লেখা নয়, category URL থেকেই

  const [category, result] = await Promise.all([getCategory(slug), browseProducts({ ...query, category: slug })]);
  if (!category) notFound(); // এমন category নেই → "not found" page

  return (
    <div className="page-container py-5">
      <Breadcrumbs
        items={[
          { label: "Categories", href: "/categories" },
          ...(category.parent ? [{ label: category.parent.name, href: `/category/${category.parent.slug}` }] : []),
          { label: category.name },
        ]}
      />

      {/* category-র নাম, ছবি আর বর্ণনা */}
      <header className="mb-4 flex items-center gap-4 rounded-xl border border-line bg-white p-4">
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-page">
          <Image src={category.icon} alt="" width={44} height={44} unoptimized />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{category.name}</h1>
          {category.description && <p className="mt-0.5 text-sm text-muted">{category.description}</p>}
        </div>
      </header>

      {/* ছোট category-র chip (যেমন Electronic Devices → Smartphones, Laptops) */}
      {category.children.length > 0 && (
        <nav aria-label="Sub-categories" className="mb-4 flex flex-wrap gap-2">
          {category.children.map((child) => (
            <Link
              key={child.slug}
              href={`/category/${child.slug}`}
              className="flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-sm font-medium hover:border-brand-300 hover:text-brand-700"
            >
              <Image src={child.icon} alt="" width={18} height={18} unoptimized />
              {child.name}
            </Link>
          ))}
        </nav>
      )}

      <ProductBrowser
        basePath={`/category/${category.slug}`}
        params={query}
        result={result}
        defaultSort="best-selling"
        emptyState={
          <>
            <p className="font-semibold">No products in {category.name} yet.</p>
            <p className="mt-1 text-sm text-muted">
              Sellers are adding new items every day.{" "}
              <Link href="/categories" className="font-semibold text-brand-700 hover:underline">
                See other categories
              </Link>
              .
            </p>
          </>
        }
      />
    </div>
  );
}
