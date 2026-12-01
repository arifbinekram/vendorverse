import Link from "next/link";

import { formatDateTime } from "@/lib/dates";
import type { Campaign } from "@/types";

import StatusBadge from "./StatusBadge";

// /campaigns page-এর একটা ছোট campaign card (ছোট banner + নাম + সময়)
export default function CampaignCard({ campaign }: { campaign: Campaign }) {
  return (
    <Link
      href={`/campaign/${campaign.slug}`}
      className="group overflow-hidden rounded-xl border border-line bg-white transition-shadow hover:shadow-lg hover:shadow-brand-900/10"
    >
      {/* ছোট banner */}
      <div className="relative h-36 px-5 py-4 text-white" style={{ background: campaign.background }}>
        <span className="text-[10px] font-semibold text-amber-200">{campaign.tag}</span>
        <p className="mt-1 text-3xl font-black leading-none tracking-tight text-gold">{campaign.title}</p>
        <p className="text-lg font-black leading-tight">{campaign.subtitle}</p>
        <div className="absolute right-3 top-3">
          <StatusBadge status={campaign.status} />
        </div>
      </div>
      {/* নিচের লেখা */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-ink group-hover:text-brand-700">{campaign.name}</p>
          <p className="text-muted">
            {campaign.status === "UPCOMING"
              ? `Starts ${formatDateTime(campaign.startsAt)}`
              : `Ends ${formatDateTime(campaign.endsAt)}`}
          </p>
        </div>
        <span className="shrink-0 text-muted">{campaign.productCount ?? 0} products</span>
      </div>
    </Link>
  );
}
