import type { Metadata } from "next";
import Link from "next/link";

import InfoPage, { InfoList, InfoSection } from "@/components/info/InfoPage";

export const metadata: Metadata = { title: "VV Express Delivery | VendorVerse" };

// order-এর ধাপগুলো (Tashfiq-এর order status-এর সাথে মিলিয়ে)
const stages = [
  { status: "Pending", text: "Order received." },
  { status: "Confirmed", text: "The seller accepted it." },
  { status: "Processing", text: "Being packed." },
  { status: "Shipped", text: "With the courier; tracking number added." },
  { status: "Delivered", text: "Paid and received." },
];

// /express — delivery charge, সময় আর tracking
export default function ExpressPage() {
  return (
    <InfoPage
      title="VV Express Delivery"
      path="/express"
      intro="VV Express delivers every VendorVerse order to your door, and you pay in cash when it arrives."
    >
      <InfoSection title="Delivery fee">
        <InfoList
          items={[
            "৳60 for each store in your order.",
            <>
              Free for a store when its items in your order are marked <b>Free Delivery</b>.
            </>,
            "A free-shipping voucher removes the delivery fee at checkout.",
          ]}
        />
      </InfoSection>

      <InfoSection title="Delivery time">
        <p>Standard delivery takes 2–4 days, the same estimate shown on every product page.</p>
      </InfoSection>

      <InfoSection title="Order stages">
        <ol className="grid gap-2 sm:grid-cols-5">
          {stages.map((stage, i) => (
            <li key={stage.status} className="rounded-lg bg-page p-3">
              <p className="text-xs font-bold text-brand-700">Step {i + 1}</p>
              <p className="font-semibold text-ink">{stage.status}</p>
              <p className="text-xs text-muted">{stage.text}</p>
            </li>
          ))}
        </ol>
        <p>
          Follow your parcel from{" "}
          <Link href="/orders/lookup" className="font-semibold text-brand-700 hover:underline">Track Guest Order</Link> or{" "}
          <Link href="/orders" className="font-semibold text-brand-700 hover:underline">My Orders</Link>.
        </p>
      </InfoSection>

      <InfoSection title="Cash on delivery">
        <p>Check the parcel in front of the rider, then pay the amount shown in your order.</p>
      </InfoSection>
    </InfoPage>
  );
}
