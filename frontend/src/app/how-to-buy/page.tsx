import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import InfoPage, { InfoSection } from "@/components/info/InfoPage";

export const metadata: Metadata = { title: "How to Buy | VendorVerse" };

// কেনার ধাপগুলো — ওয়েবসাইটের আসল feature-গুলোর সাথে মিলিয়ে
const steps: { title: string; text: ReactNode }[] = [
  {
    title: "Find a product",
    text: (
      <>
        Type in the search bar (product name, brand or store), or browse{" "}
        <Link href="/categories" className="font-semibold text-brand-700 hover:underline">Categories</Link>,{" "}
        <Link href="/campaign/flash-sale" className="font-semibold text-brand-700 hover:underline">Flash Sale</Link> and{" "}
        <Link href="/campaigns" className="font-semibold text-brand-700 hover:underline">Campaigns</Link>. Use the filters to
        sort by price or show only VV Mall and free-delivery items.
      </>
    ),
  },
  {
    title: "Check the product page",
    text: "See the price, stock, delivery, return days and the seller. If a campaign is running, the campaign price and the time it ends are shown above the price.",
  },
  {
    title: "Collect a voucher",
    text: (
      <>
        Collect vouchers on the homepage or the{" "}
        <Link href="/vouchers" className="font-semibold text-brand-700 hover:underline">Vouchers page</Link>. Each voucher can
        be used once and may need a minimum spend.
      </>
    ),
  },
  {
    title: "Add to cart",
    text: "Add items from different stores to the same cart. You can buy up to 20 of each item.",
  },
  {
    title: "Checkout",
    text: "Enter your delivery address and apply one of your collected vouchers. The order summary shows campaign prices, the delivery fee (৳60 per store, free when the items have free delivery), your voucher discount and the final total.",
  },
  {
    title: "Pay on delivery and track",
    text: (
      <>
        Pay cash when the parcel arrives. Track it any time from{" "}
        <Link href="/orders/lookup" className="font-semibold text-brand-700 hover:underline">Track Guest Order</Link>, or from{" "}
        <Link href="/orders" className="font-semibold text-brand-700 hover:underline">My Orders</Link> if you are signed in.
      </>
    ),
  },
];

// /how-to-buy
export default function HowToBuyPage() {
  return (
    <InfoPage title="How to Buy" path="/how-to-buy" intro="Shopping on VendorVerse takes six simple steps.">
      <ol className="space-y-4">
        {steps.map((step, i) => (
          <li key={step.title} className="flex gap-4">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white">{i + 1}</span>
            <div>
              <h2 className="font-bold">{step.title}</h2>
              <p className="mt-0.5 text-sm leading-6 text-ink/80">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <InfoSection title="Tip">
        <p>
          <Link href="/signup" className="font-semibold text-brand-700 hover:underline">Create an account</Link> to save your
          addresses, keep a wishlist and see all your orders in one place.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
