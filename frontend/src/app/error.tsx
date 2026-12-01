"use client"; // Error page browser-এ চলে ("Try again" button)

import Image from "next/image";

// কোনো page-এর data আনতে সমস্যা হলে (যেমন backend বা PostgreSQL বন্ধ) এটা দেখায়
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="page-container flex flex-col items-center py-20 text-center">
      <Image src="/images/mock/package.svg" alt="" width={96} height={96} />
      <h1 className="mt-5 text-2xl font-bold tracking-tight">Could not load this page</h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        The VendorVerse backend did not answer. Make sure PostgreSQL and the backend (port 4000) are running, then try
        again.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 rounded-lg bg-accent-500 px-6 py-2.5 text-sm font-bold text-white hover:bg-accent-600"
      >
        Try again
      </button>
    </div>
  );
}
