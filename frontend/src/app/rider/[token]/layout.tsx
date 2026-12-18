import { Suspense, type ReactNode } from "react";

// Rider page URL থেকে token পড়ে (params) — Next.js 16-এ এটা <Suspense>-এর ভেতরে থাকতে হয়, নইলে production build ব্যর্থ হয়
export default function RiderLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<p className="page-container py-8 text-sm text-muted">Loading delivery…</p>}>{children}</Suspense>;
}
