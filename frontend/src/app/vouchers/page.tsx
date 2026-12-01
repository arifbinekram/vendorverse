import { Suspense } from "react";

import VoucherList from "@/components/campaign/VoucherList";
import { getLiveVouchers } from "@/lib/api";

// /vouchers — এখন চলমান সব voucher, এখান থেকেও collect করা যায়
export default function VouchersPage() {
  return (
    <Suspense fallback={<div className="page-container py-8 text-sm text-muted">Loading vouchers...</div>}>
      <VouchersContent />
    </Suspense>
  );
}

async function VouchersContent() {
  const vouchers = await getLiveVouchers();
  return (
    <div className="page-container space-y-4 py-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Vouchers</h1>
        <p className="mt-1 text-sm text-muted">Collect a voucher now and use its code at checkout.</p>
      </div>
      <VoucherList vouchers={vouchers} />
    </div>
  );
}
