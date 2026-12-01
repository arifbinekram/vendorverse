"use client"; // collect করা অবস্থা browser-এ রাখতে হয়

import { useVoucherWallet } from "@/lib/useVoucherWallet";
import type { Voucher } from "@/types";

import VoucherTicket from "./VoucherTicket";

// অনেকগুলো voucher-এর grid (campaign page আর /vouchers page-এ)
export default function VoucherList({ vouchers }: { vouchers: Voucher[] }) {
  const { collected, busyId, error, collect } = useVoucherWallet();

  if (vouchers.length === 0) return <p className="text-sm text-muted">No vouchers right now.</p>;

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {vouchers.map((voucher) => (
          <VoucherTicket
            key={voucher.id}
            voucher={voucher}
            collected={collected.includes(voucher.id)}
            busy={busyId === voucher.id}
            onCollect={() => collect(voucher.id)}
          />
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
