import type { Metadata } from "next";

import InfoPage, { InfoList, InfoSection } from "@/components/info/InfoPage";

export const metadata: Metadata = { title: "Privacy Policy | VendorVerse" };

// /privacy — কী তথ্য রাখা হয় (ওয়েবসাইট আসলে যা রাখে, ঠিক সেটাই লেখা)
export default function PrivacyPage() {
  return (
    <InfoPage
      title="Privacy Policy"
      path="/privacy"
      updated="December 2026"
      intro="This page explains what VendorVerse stores about you and why."
    >
      <InfoSection title="What we store">
        <InfoList
          items={[
            <>
              <b>Account:</b> your name, email and password. The password is stored only as a secure hash, never as plain
              text.
            </>,
            <>
              <b>Orders:</b> the recipient name, phone number, delivery address and the email used to track the order.
            </>,
            <>
              <b>Saved addresses and wishlist</b>, if you have an account.
            </>,
            <>
              <b>In your browser:</b> your cart, and a random visitor ID used for collected vouchers and VV Coins
              check-ins. The visitor ID does not contain your name.
            </>,
            <>
              <b>Help Center chats:</b> messages are saved so the conversation can continue, and are sent to an AI service
              (Google Gemini) to write the answers.
            </>,
          ]}
        />
      </InfoSection>

      <InfoSection title="How we use it">
        <p>
          Only to run the marketplace: delivering orders, managing your account, vouchers and coins, and answering support
          questions. We do not sell your personal data.
        </p>
      </InfoSection>

      <InfoSection title="Your choices">
        <InfoList
          items={[
            "Clear your browser storage to remove your cart and visitor ID from this device.",
            "Contact us to correct or delete your account data.",
            "Never share passwords, PINs, OTPs or card numbers in chat.",
          ]}
        />
      </InfoSection>
    </InfoPage>
  );
}
