import { Suspense } from "react";

import GuestOrderLookupForm from "@/components/orders/GuestOrderLookupForm";

export default function GuestOrderLookupPage({ searchParams }: PageProps<"/orders/lookup">) {
  return (
    <Suspense fallback={<div className="page-container py-8">Loading order lookup...</div>}>
      <LookupContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LookupContent({
  searchParams,
}: {
  searchParams: PageProps<"/orders/lookup">["searchParams"];
}) {
  const query = await searchParams;
  const orderNumber = Array.isArray(query.orderNumber) ? query.orderNumber[0] : query.orderNumber;
  return <GuestOrderLookupForm initialOrderNumber={orderNumber ?? ""} />;
}
