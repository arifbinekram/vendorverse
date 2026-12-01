import { Zap } from "lucide-react";
import Image from "next/image";

import CountdownTimer from "@/components/home/CountdownTimer";
import { formatDateTime } from "@/lib/dates";
import type { Campaign } from "@/types";

import StatusBadge from "./StatusBadge";

// Campaign page-এর উপরের বড় banner: লেখা, অবস্থা, আর countdown
export default function CampaignHero({ campaign }: { campaign: Campaign }) {
  return (
    <section className="relative overflow-hidden rounded-xl text-white" style={{ background: campaign.background }}>
      {/* হালকা বিন্দুর নকশা (homepage banner-এর মতো) */}
      <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,.18)_1px,transparent_1px)] bg-[length:18px_18px] opacity-40" />

      <div className="relative z-10 flex flex-col gap-6 px-6 py-8 sm:px-10 md:flex-row md:items-center md:justify-between">
        {/* বাম পাশ: campaign-এর লেখা */}
        <div className="max-w-xl">
          <span className="flex w-fit items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-amber-200">
            <Zap size={12} className="text-gold" aria-hidden="true" />
            {campaign.tag}
          </span>
          <h1 className="mt-3 text-5xl font-black leading-none tracking-tight text-gold sm:text-7xl">{campaign.title}</h1>
          <p className="text-2xl font-black leading-tight tracking-tight sm:text-4xl">{campaign.subtitle}</p>
          <p className="mt-2 text-sm font-medium opacity-90">{campaign.description}</p>
        </div>

        {/* ডান পাশ: অবস্থা + countdown + তারিখ */}
        <div className="flex items-center gap-5">
          <div className="hidden gap-2 lg:flex">
            {campaign.images.slice(0, 3).map((src, i) => (
              <Image key={src + i} src={src} alt="" width={64} height={64} className="drop-shadow-xl" />
            ))}
          </div>
          <div className="rounded-xl bg-black/25 px-5 py-4">
            <StatusBadge status={campaign.status} />
            <div className="mt-3">
              {campaign.status === "LIVE" && <CountdownTimer endsAt={campaign.endsAt} label="Ends in" tone="light" />}
              {campaign.status === "UPCOMING" && (
                <CountdownTimer endsAt={campaign.startsAt} label="Starts in" tone="light" />
              )}
              {campaign.status === "ENDED" && <p className="text-sm font-semibold">This campaign has ended.</p>}
            </div>
            <p className="mt-3 text-[11px] opacity-80">
              {formatDateTime(campaign.startsAt)} – {formatDateTime(campaign.endsAt)}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
