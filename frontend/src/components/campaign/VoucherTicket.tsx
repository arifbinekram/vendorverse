"use client"; // "Collect" button চাপা যায় — browser-এ চলে

import type { Voucher } from "@/types";

type VoucherTicketProps = {
  voucher: Voucher;
  collected: boolean; // এই visitor আগেই নিয়েছে কিনা
  busy: boolean; // এখন collect হচ্ছে কিনা
  onCollect: () => void;
  compact?: boolean; // homepage-এর ছোট card-এ code/বাকি সংখ্যা লুকানো
};

// কাটা দাগের border দেওয়া voucher "টিকিট" + ডানে Collect button
export default function VoucherTicket({ voucher, collected, busy, onCollect, compact = false }: VoucherTicketProps) {
  const isShipping = voucher.type === "FREE_SHIPPING"; // free shipping বেগুনি, বাকিগুলো কমলা
  const canCollect = voucher.status === "LIVE" && !collected;

  // button-এর লেখা অবস্থা অনুযায়ী
  const label = collected
    ? "Collected"
    : voucher.status === "UPCOMING"
      ? "Soon"
      : voucher.status === "SOLD_OUT"
        ? "Sold out"
        : voucher.status !== "LIVE"
          ? "Ended"
          : busy
            ? "..."
            : "Collect";

  return (
    <div
      className={`flex items-center rounded-lg border border-dashed ${
        isShipping ? "border-brand-300 bg-brand-50" : "border-accent-400 bg-accent-50"
      }`}
    >
      <div className="min-w-0 flex-1 px-3 py-2">
        <p className={`truncate text-base font-extrabold ${isShipping ? "text-brand-600" : "text-accent-500"}`}>
          {voucher.title}
        </p>
        <p className="truncate text-[11px] text-muted">{voucher.condition}</p>
        {!compact && (
          <p className="mt-0.5 truncate text-[11px] text-muted">
            Code <b className="text-ink">{voucher.code}</b> · {voucher.remaining} left
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={onCollect}
        disabled={!canCollect || busy}
        className={`mr-2.5 shrink-0 rounded-md px-3 py-1 text-xs font-bold text-white ${
          collected
            ? "bg-emerald-600"
            : !canCollect
              ? "bg-zinc-400"
              : isShipping
                ? "bg-brand-600 hover:bg-brand-700"
                : "bg-accent-500 hover:bg-accent-600"
        }`}
      >
        {label}
      </button>
    </div>
  );
}
