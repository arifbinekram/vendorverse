import Link from "next/link";
import type { ReactNode } from "react";

import Breadcrumbs from "@/components/browse/Breadcrumbs";

// Footer আর top bar-এর তথ্যের page-গুলো (About, Terms ...) — সবগুলোর একই ফ্রেম:
// বামে লেখা, ডানে অন্য তথ্যের page-এর link
const sideLinks = [
  {
    title: "Customer Care",
    links: [
      { label: "Help Center", href: "/help" },
      { label: "How to Buy", href: "/how-to-buy" },
      { label: "Returns & Refunds", href: "/returns" },
      { label: "VV Express Delivery", href: "/express" },
      { label: "Track Guest Order", href: "/orders/lookup" },
      { label: "Contact Us", href: "/contact" },
    ],
  },
  {
    title: "VendorVerse",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Sell on VendorVerse", href: "/sell" },
      { label: "Terms & Conditions", href: "/terms" },
      { label: "Privacy Policy", href: "/privacy" },
    ],
  },
];

type InfoPageProps = {
  title: string; // page-এর বড় শিরোনাম
  intro: string; // শিরোনামের নিচের এক-দুই লাইন
  path: string; // এই page-এর path (ডান পাশে কোনটা এখন খোলা তা বোঝাতে)
  updated?: string; // শেষ কবে বদলানো (Terms/Privacy-তে)
  children: ReactNode;
};

export default function InfoPage({ title, intro, path, updated, children }: InfoPageProps) {
  return (
    <div className="page-container py-5">
      <Breadcrumbs items={[{ label: title }]} />
      <div className="grid gap-5 lg:grid-cols-[1fr_260px]">
        <article className="rounded-xl border border-line bg-white p-5 sm:p-7">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-2 text-muted">{intro}</p>
          {updated && <p className="mt-1 text-xs text-muted">Last updated: {updated}</p>}
          <div className="mt-6 space-y-7">{children}</div>
        </article>

        <aside className="h-fit space-y-5 rounded-xl border border-line bg-white p-5 text-sm">
          {sideLinks.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="mb-2 font-bold">{group.title}</h2>
              <ul className="space-y-1.5">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={link.href === path ? "page" : undefined}
                      className={link.href === path ? "font-semibold text-brand-700" : "text-ink/80 hover:text-brand-700"}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </aside>
      </div>
    </div>
  );
}

// page-এর একটা অংশ: ছোট শিরোনাম + লেখা
export function InfoSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-2 space-y-2 text-sm leading-6 text-ink/80">{children}</div>
    </section>
  );
}

// বুলেট দেওয়া তালিকা
export function InfoList({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}
