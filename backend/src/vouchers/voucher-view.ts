// Voucher-এর ছোট helper: status, শর্তের লেখা, ছাড়ের হিসাব আর JSON আকার
import type { Voucher } from "@prisma/client";

// voucher-এর অবস্থা (SOLD_OUT = সবগুলো collect হয়ে গেছে)
export type VoucherStatus = "UPCOMING" | "LIVE" | "ENDED" | "OFF" | "SOLD_OUT";

// 1499 → "৳1,499"
const taka = (amount: number) => `৳${amount.toLocaleString("en-IN")}`;

// এখনকার সময় আর collect-এর সংখ্যা দেখে status ঠিক করা
export function getVoucherStatus(
  voucher: Pick<Voucher, "isActive" | "startsAt" | "endsAt" | "claimedCount" | "totalQuantity">,
  now = new Date(),
): VoucherStatus {
  if (!voucher.isActive) return "OFF";
  if (now < voucher.startsAt) return "UPCOMING";
  if (now > voucher.endsAt) return "ENDED";
  if (voucher.claimedCount >= voucher.totalQuantity) return "SOLD_OUT";
  return "LIVE";
}

// card-এর নিচের ছোট লেখা: "Min. spend ৳1,499 · Up to ৳1,000"
export function voucherCondition(voucher: Pick<Voucher, "minSpend" | "maxDiscount">): string {
  const spend = voucher.minSpend > 0 ? `Min. spend ${taka(voucher.minSpend)}` : "No minimum spend";
  return voucher.maxDiscount ? `${spend} · Up to ${taka(voucher.maxDiscount)}` : spend;
}

// কত টাকা ছাড় হবে (Orders-এর checkout এই হিসাব ব্যবহার করবে)
export function calculateDiscount(
  voucher: Pick<Voucher, "type" | "value" | "maxDiscount">,
  subtotal: number,
): { discount: number; freeShipping: boolean } {
  if (voucher.type === "FREE_SHIPPING") return { discount: 0, freeShipping: true }; // delivery charge মাফ
  if (voucher.type === "AMOUNT_OFF") return { discount: Math.min(voucher.value, subtotal), freeShipping: false }; // নির্দিষ্ট টাকা
  const percent = Math.floor((subtotal * voucher.value) / 100); // % ছাড়
  return { discount: voucher.maxDiscount ? Math.min(percent, voucher.maxDiscount) : percent, freeShipping: false };
}

// database-এর voucher → frontend-এর JSON আকার
export function toVoucherView(
  voucher: Voucher & { campaign?: { slug: string; name: string } | null },
  now = new Date(),
) {
  return {
    id: voucher.id,
    code: voucher.code,
    title: voucher.title,
    type: voucher.type,
    value: voucher.value,
    minSpend: voucher.minSpend,
    maxDiscount: voucher.maxDiscount,
    totalQuantity: voucher.totalQuantity,
    claimedCount: voucher.claimedCount,
    usedCount: voucher.usedCount,
    remaining: Math.max(0, voucher.totalQuantity - voucher.claimedCount), // আর কতজন নিতে পারবে
    startsAt: voucher.startsAt.toISOString(),
    endsAt: voucher.endsAt.toISOString(),
    isActive: voucher.isActive,
    showOnHome: voucher.showOnHome,
    campaignId: voucher.campaignId,
    campaign: voucher.campaign ? { slug: voucher.campaign.slug, name: voucher.campaign.name } : null,
    status: getVoucherStatus(voucher, now),
    condition: voucherCondition(voucher),
  };
}
