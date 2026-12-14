import type { Metadata } from "next";
import Link from "next/link";

import InfoPage, { InfoList, InfoSection } from "@/components/info/InfoPage";

export const metadata: Metadata = { title: "Sell on VendorVerse" };

// seller হওয়ার ধাপ
const steps = [
  "Apply with your shop name, owner name, phone number, city and the categories you sell.",
  "Our team checks your details and opens your vendor account and store.",
  "List your products with title, price, stock, photos and category.",
  "Join campaigns such as the 12.12 Grand Sale or the Flash Sale with your own campaign price.",
  "Pack the orders you receive; VV Express collects them, delivers them and collects the cash.",
];

// /sell — "Become a Seller" আর "Sell on VendorVerse" link এখানে আনে
export default function SellPage() {
  return (
    <InfoPage
      title="Sell on VendorVerse"
      path="/sell"
      intro="Open your own store and reach shoppers all over Bangladesh."
    >
      <InfoSection title="Why sell here">
        <InfoList
          items={[
            "Your store sits next to many others, so shoppers can buy from you and other stores in one order.",
            "Campaigns, Flash Sales and vouchers bring extra buyers to your products.",
            "Official brands get the VV Mall badge.",
            "No payment gateway needed — VV Express handles cash on delivery.",
          ]}
        />
      </InfoSection>

      <InfoSection title="How it works">
        <ol className="list-decimal space-y-1 pl-5">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </InfoSection>

      <InfoSection title="Fees">
        <p>Listing products is free. A commission applies only to delivered orders; the rate is shared during onboarding.</p>
      </InfoSection>

      <div className="rounded-xl bg-brand-50 p-5">
        <p className="font-bold text-brand-800">Ready to start?</p>
        <p className="mt-1 text-sm text-ink/80">Send us your shop details and our seller team will get back to you.</p>
        <Link
          href="/contact"
          className="mt-3 inline-block rounded-lg bg-accent-500 px-5 py-2 text-sm font-bold text-white hover:bg-accent-600"
        >
          Contact the seller team
        </Link>
      </div>
    </InfoPage>
  );
}
