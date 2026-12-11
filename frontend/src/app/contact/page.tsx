import type { Metadata } from "next";
import Link from "next/link";

import InfoPage, { InfoSection } from "@/components/info/InfoPage";

export const metadata: Metadata = { title: "Contact Us | VendorVerse" };

// যোগাযোগের উপায়গুলো — সবচেয়ে দ্রুত উত্তর Help Center-এ
const channels = [
  {
    title: "AI Help Center",
    text: "Chat any time about orders, delivery, returns and payments. Answers in English or Bangla.",
    action: { label: "Open Help Center", href: "/help" },
  },
  {
    title: "Track an order",
    text: "Use your order number and checkout email to see where your parcel is.",
    action: { label: "Track order", href: "/orders/lookup" },
  },
  {
    title: "Sell on VendorVerse",
    text: "Want to open a store? Read how selling works and what you need to apply.",
    action: { label: "Seller information", href: "/sell" },
  },
];

// /contact
export default function ContactPage() {
  return (
    <InfoPage
      title="Contact Us"
      path="/contact"
      intro="Most questions are answered fastest by our Help Center. For anything else, write to us and we will reply within one business day."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        {channels.map((channel) => (
          <div key={channel.title} className="flex flex-col rounded-xl border border-line bg-page p-4">
            <h2 className="font-bold">{channel.title}</h2>
            <p className="mt-1 flex-1 text-sm text-muted">{channel.text}</p>
            <Link
              href={channel.action.href}
              className="mt-3 rounded-lg bg-brand-600 px-3 py-2 text-center text-sm font-semibold text-white hover:bg-brand-700"
            >
              {channel.action.label}
            </Link>
          </div>
        ))}
      </div>

      <InfoSection title="Email and office">
        <p>
          Email: <b>support@vendorverse.example</b>
          <br />
          Office: Bashundhara R/A, Dhaka 1229
          <br />
          Hours: Sunday to Thursday, 10:00 AM – 6:00 PM
        </p>
        <p className="text-muted">Please include your order number. Never send passwords, PINs or OTPs to anyone.</p>
      </InfoSection>
    </InfoPage>
  );
}
