import type { Metadata } from "next";
import Link from "next/link";

import InfoPage, { InfoList, InfoSection } from "@/components/info/InfoPage";

export const metadata: Metadata = { title: "Returns & Refunds | VendorVerse" };

// /returns — ফেরত আর টাকা ফেরতের নিয়ম
export default function ReturnsPage() {
  return (
    <InfoPage
      title="Returns & Refunds"
      path="/returns"
      intro="Changed your mind or received the wrong item? Most products can be returned within 14 days of delivery."
    >
      <InfoSection title="Return window">
        <p>
          The return period is shown on every product page (14 days for most items). Products with a warranty are covered
          by the warranty shown on their page after the return period ends.
        </p>
      </InfoSection>

      <InfoSection title="What can be returned">
        <InfoList
          items={[
            "Items that are unused, in their original packaging, with all tags and accessories.",
            "Wrong, damaged or faulty items — report these within 48 hours of delivery.",
          ]}
        />
      </InfoSection>

      <InfoSection title="What cannot be returned">
        <InfoList
          items={[
            "Fresh food such as fruit, once delivered.",
            "Opened personal-care and beauty products.",
            "Items damaged by misuse after delivery.",
          ]}
        />
      </InfoSection>

      <InfoSection title="How to request a return">
        <p>
          Open the{" "}
          <Link href="/help" className="font-semibold text-brand-700 hover:underline">Help Center</Link> and share your
          order number. The seller reviews the request within 2 business days, and VV Express collects the parcel from
          your address.
        </p>
      </InfoSection>

      <InfoSection title="Refunds">
        <InfoList
          items={[
            "Cash-on-delivery orders are refunded to your mobile wallet or bank account within 5–7 business days after the returned item passes inspection.",
            "Orders cancelled before shipping cost you nothing.",
            "A voucher used on an order is not restored if the order is cancelled or returned.",
          ]}
        />
      </InfoSection>
    </InfoPage>
  );
}
