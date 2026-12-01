// Admin campaign page-এর ছোট helper আর type
import type { Campaign, CampaignType, Voucher, VoucherType } from "@/types";

// সব input-এর একই চেহারা (Tashfiq-এর product form-এর মতো)
export const fieldClass =
  "mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

// ছোট button-এর চেহারা
export const smallButton = "rounded-md border border-line px-2 py-1 text-[11px] font-semibold hover:bg-brand-50";

// message দেখানোর function-এর আকার
export type Notify = (kind: "ok" | "error", text: string) => void;

// ISO → <input type="datetime-local">-এর মান, browser-এর local সময়ে: "2026-12-02T10:30"
export function toInputDate(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// input-এর মান → ISO (backend এটাই নেয়)
export function fromInputDate(value: string): string {
  return new Date(value).toISOString();
}

// banner-এর তৈরি করা রং — admin শুধু বেছে নেয়
export const backgroundPresets = [
  {
    name: "Purple festival",
    value:
      "radial-gradient(circle at 80% 45%, #ff8a3d 0%, rgba(255,138,61,0) 40%), linear-gradient(115deg, #2a0b63 0%, #5b21b6 52%, #b4237a 100%)",
  },
  {
    name: "Blue tech",
    value:
      "radial-gradient(circle at 78% 40%, #38bdf8 0%, rgba(56,189,248,0) 42%), linear-gradient(115deg, #0b1b3f 0%, #1e3a8a 55%, #6d28d9 100%)",
  },
  {
    name: "Green fresh",
    value:
      "radial-gradient(circle at 80% 45%, #a3e635 0%, rgba(163,230,53,0) 42%), linear-gradient(115deg, #064e3b 0%, #0e7a6e 55%, #15a34a 100%)",
  },
  {
    name: "Pink mall",
    value:
      "radial-gradient(circle at 80% 45%, #f472b6 0%, rgba(244,114,182,0) 42%), linear-gradient(115deg, #1b0742 0%, #3b0f86 55%, #db2777 100%)",
  },
  {
    name: "Orange flash",
    value:
      "radial-gradient(circle at 80% 45%, #fde047 0%, rgba(253,224,71,0) 40%), linear-gradient(115deg, #7c2d12 0%, #ea580c 55%, #f59e0b 100%)",
  },
  {
    name: "Night gold",
    value:
      "radial-gradient(circle at 80% 45%, #facc15 0%, rgba(250,204,21,0) 40%), linear-gradient(115deg, #0f172a 0%, #1e3a8a 55%, #7c3aed 100%)",
  },
];

// backend-এর CampaignDto-র আকার
export type CampaignPayload = {
  name: string;
  slug?: string;
  type: CampaignType;
  tag: string;
  title: string;
  subtitle: string;
  description: string;
  ctaLabel: string;
  background: string;
  images: string[];
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  showOnHome: boolean;
  sortOrder: number;
};

// list-এর campaign → পুরো update-এর payload (এক click-এর কাজে লাগে)
export function campaignToPayload(campaign: Campaign): CampaignPayload {
  return {
    name: campaign.name,
    slug: campaign.slug,
    type: campaign.type,
    tag: campaign.tag,
    title: campaign.title,
    subtitle: campaign.subtitle,
    description: campaign.description,
    ctaLabel: campaign.ctaLabel,
    background: campaign.background,
    images: campaign.images,
    startsAt: campaign.startsAt,
    endsAt: campaign.endsAt,
    isActive: campaign.isActive,
    showOnHome: campaign.showOnHome,
    sortOrder: campaign.sortOrder,
  };
}

// backend-এর VoucherDto-র আকার
export type VoucherPayload = {
  code: string;
  title: string;
  type: VoucherType;
  value: number;
  minSpend: number;
  maxDiscount: number | null;
  totalQuantity: number;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  showOnHome: boolean;
  campaignId: string | null;
};

// list-এর voucher → পুরো update-এর payload
export function voucherToPayload(voucher: Voucher): VoucherPayload {
  return {
    code: voucher.code,
    title: voucher.title,
    type: voucher.type,
    value: voucher.value,
    minSpend: voucher.minSpend,
    maxDiscount: voucher.maxDiscount,
    totalQuantity: voucher.totalQuantity,
    startsAt: voucher.startsAt,
    endsAt: voucher.endsAt,
    isActive: voucher.isActive,
    showOnHome: voucher.showOnHome,
    campaignId: voucher.campaignId,
  };
}

// admin-এর একটা campaign product (edit table-এর সারি)
export type AdminCampaignItem = {
  productId: string;
  title: string;
  image: string;
  regularPrice: number;
  dealPrice: number;
  stockLimit: number;
  soldCount: number;
};

// edit করার জন্য আনা campaign = সব field + product list
export type AdminCampaignDetail = Campaign & { items: AdminCampaignItem[] };
