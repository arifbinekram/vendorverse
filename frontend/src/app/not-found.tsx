import Image from "next/image";
import Link from "next/link";

// ভুল link বা মুছে ফেলা product/category/campaign-এ গেলে এটা দেখায় (HTTP 404)।
// Header আর footer layout.tsx থেকে আসে, তাই user পথ হারায় না।
export default function NotFound() {
  return (
    <div className="page-container flex flex-col items-center py-20 text-center">
      <Image src="/images/mock/package.svg" alt="" width={96} height={96} />
      <h1 className="mt-5 text-2xl font-bold tracking-tight">We couldn&apos;t find that page</h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        The link may be wrong, or the product or campaign is no longer available. Try searching, or start from one of these.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="rounded-lg bg-accent-500 px-6 py-2.5 text-sm font-bold text-white hover:bg-accent-600">
          Back to Home
        </Link>
        <Link
          href="/categories"
          className="rounded-lg border border-line bg-white px-6 py-2.5 text-sm font-bold text-ink hover:border-brand-300 hover:text-brand-700"
        >
          All Categories
        </Link>
        <Link
          href="/campaigns"
          className="rounded-lg border border-line bg-white px-6 py-2.5 text-sm font-bold text-ink hover:border-brand-300 hover:text-brand-700"
        >
          Campaigns
        </Link>
      </div>
    </div>
  );
}
