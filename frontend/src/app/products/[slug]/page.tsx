import { notFound } from "next/navigation";
import { Suspense } from "react";

import ProductDetailsView from "@/components/product/ProductDetailsView";
import { getProductBySlug } from "@/lib/api";

export default function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="page-container py-10 text-sm text-muted">Loading product details...</div>
      }
    >
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  return <ProductDetailsView product={product} />;
}