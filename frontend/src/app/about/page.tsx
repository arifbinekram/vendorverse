import type { Metadata } from "next";
import Link from "next/link";

import InfoPage, { InfoList, InfoSection } from "@/components/info/InfoPage";

export const metadata: Metadata = { title: "About Us | VendorVerse" };

// /about — VendorVerse কী, কী পাওয়া যায়
export default function AboutPage() {
  return (
    <InfoPage
      title="About VendorVerse"
      path="/about"
      intro="VendorVerse is a multi-vendor online marketplace for Bangladesh: many independent stores, one cart, and cash on delivery."
    >
      <InfoSection title="What we do">
        <p>
          Sellers open their own stores on VendorVerse and list their products. Shoppers search, compare and buy from
          several stores in a single order, then pay in cash when the parcel arrives.
        </p>
      </InfoSection>

      <InfoSection title="What you will find here">
        <InfoList
          items={[
            <>
              <Link href="/categories" className="font-semibold text-brand-700 hover:underline">12 big categories</Link> with
              sub-categories, from smartphones to groceries.
            </>,
            <>
              <b>VV Mall</b> — official brand stores, marked with a VV Mall badge.
            </>,
            <>
              <Link href="/campaigns" className="font-semibold text-brand-700 hover:underline">Campaigns</Link> such as the
              12.12 Grand Sale and the daily Flash Sale, with special campaign prices.
            </>,
            <>
              <Link href="/vouchers" className="font-semibold text-brand-700 hover:underline">Vouchers</Link> you collect and
              use at checkout, and VV Coins for daily check-ins.
            </>,
            <>
              An <Link href="/help" className="font-semibold text-brand-700 hover:underline">AI Help Center</Link> that answers
              questions about orders, delivery and returns.
            </>,
          ]}
        />
      </InfoSection>

      <InfoSection title="Fair prices, checked every time">
        <p>
          Every price comes from our database. When a campaign is running, its price is applied automatically on the
          product page, in the cart and in your order. At checkout we check prices, stock and vouchers again, so you pay
          exactly what the order summary shows.
        </p>
      </InfoSection>

      <InfoSection title="Who built it">
        <p>
          VendorVerse is a CSE327 (Software Engineering) team project at North South University, built with Next.js,
          NestJS and PostgreSQL.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
