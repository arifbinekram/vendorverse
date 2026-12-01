import type { CampaignStatus, VoucherStatus } from "@/types";

// অবস্থা অনুযায়ী রং: চলমান সবুজ, আসন্ন হলুদ, শেষ ধূসর, বন্ধ লাল
const styles: Record<CampaignStatus | VoucherStatus, string> = {
  LIVE: "bg-emerald-500 text-white",
  UPCOMING: "bg-amber-300 text-amber-950",
  ENDED: "bg-zinc-500 text-white",
  OFF: "bg-red-500 text-white",
  SOLD_OUT: "bg-zinc-500 text-white",
};

// অবস্থার লেখা
const labels: Record<CampaignStatus | VoucherStatus, string> = {
  LIVE: "Live now",
  UPCOMING: "Upcoming",
  ENDED: "Ended",
  OFF: "Turned off",
  SOLD_OUT: "Sold out",
};

// campaign বা voucher-এর ছোট রঙিন badge
export default function StatusBadge({ status }: { status: CampaignStatus | VoucherStatus }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${styles[status]}`}>
      {labels[status]}
    </span>
  );
}
