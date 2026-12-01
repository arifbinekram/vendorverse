import { Suspense } from "react";

import CampaignCard from "@/components/campaign/CampaignCard";
import { getOpenCampaigns } from "@/lib/api";

// /campaigns — এখন চলমান আর সামনে আসছে এমন সব campaign
export default function CampaignsPage() {
  return (
    <Suspense fallback={<div className="page-container py-8 text-sm text-muted">Loading campaigns...</div>}>
      <CampaignsContent />
    </Suspense>
  );
}

async function CampaignsContent() {
  const campaigns = await getOpenCampaigns();
  const live = campaigns.filter((campaign) => campaign.status === "LIVE"); // চলমান
  const upcoming = campaigns.filter((campaign) => campaign.status === "UPCOMING"); // আসন্ন

  return (
    <div className="page-container space-y-8 py-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Campaigns</h1>
        <p className="mt-1 text-sm text-muted">Sales running now and the ones coming next.</p>
      </div>

      <section aria-labelledby="live-campaigns">
        <h2 id="live-campaigns" className="mb-3 text-lg font-bold">
          Live now <span className="text-sm font-normal text-muted">({live.length})</span>
        </h2>
        {live.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {live.map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">No campaign is running right now.</p>
        )}
      </section>

      <section aria-labelledby="upcoming-campaigns">
        <h2 id="upcoming-campaigns" className="mb-3 text-lg font-bold">
          Coming soon <span className="text-sm font-normal text-muted">({upcoming.length})</span>
        </h2>
        {upcoming.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">No upcoming campaigns yet.</p>
        )}
      </section>
    </div>
  );
}
