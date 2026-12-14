import type { Metadata } from "next";
import Link from "next/link";

import InfoPage, { InfoList, InfoSection } from "@/components/info/InfoPage";

export const metadata: Metadata = { title: "Terms & Conditions | VendorVerse" };

// /terms — ব্যবহারের নিয়ম (ওয়েবসাইটের আসল নিয়মের সাথে মিলিয়ে লেখা)
export default function TermsPage() {
  return (
    <InfoPage
      title="Terms & Conditions"
      path="/terms"
      updated="December 2026"
      intro="By using VendorVerse you agree to these terms. Please read them before placing an order."
    >
      <InfoSection title="1. Your account">
        <p>
          Keep your account details correct and your password private. You are responsible for orders placed from your
          account. You can also shop as a guest; guest orders are tracked with the order number and checkout email.
        </p>
      </InfoSection>

      <InfoSection title="2. Prices and orders">
        <InfoList
          items={[
            "All prices are in Bangladeshi Taka (৳).",
            "Campaign prices apply only while the campaign is running and while its campaign stock lasts.",
            "When you place an order, prices, stock and vouchers are checked again. The total in your order confirmation is final.",
            "An order can be cancelled until it is shipped.",
          ]}
        />
      </InfoSection>

      <InfoSection title="3. Vouchers and VV Coins">
        <InfoList
          items={[
            "Collect a voucher before using it. Each voucher can be used once and only within its valid dates.",
            "Some vouchers need a minimum spend. Free-shipping vouchers remove the delivery fee only.",
            "Vouchers and VV Coins have no cash value and cannot be exchanged or transferred.",
          ]}
        />
      </InfoSection>

      <InfoSection title="4. Sellers">
        <p>
          Each store is run by an independent seller who is responsible for its products and descriptions. VendorVerse may
          hide products or suspend stores that break these terms.
        </p>
      </InfoSection>

      <InfoSection title="5. Delivery and returns">
        <p>
          Delivery is covered by our{" "}
          <Link href="/express" className="font-semibold text-brand-700 hover:underline">VV Express</Link> policy and returns
          by our <Link href="/returns" className="font-semibold text-brand-700 hover:underline">Returns & Refunds</Link> policy.
        </p>
      </InfoSection>

      <InfoSection title="6. Changes">
        <p>We may update these terms. The date at the top shows the latest version.</p>
      </InfoSection>
    </InfoPage>
  );
}
