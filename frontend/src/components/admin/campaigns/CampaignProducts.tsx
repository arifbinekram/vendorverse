"use client"; // table-এ দাম বদলানো, product যোগ/বাদ — browser-এ চলে

import Image from "next/image";
import { useState } from "react";

import { callBackend } from "@/lib/backend";
import { discountPercent, formatPrice } from "@/lib/format";
import type { Product } from "@/types";

import { fieldClass, type AdminCampaignDetail, type AdminCampaignItem, type Notify } from "./admin-helpers";

type CampaignProductsProps = {
  campaign: AdminCampaignDetail; // কোন campaign-এর product
  products: Product[]; // যোগ করার জন্য সব product
  token: string;
  onSaved: (campaign: AdminCampaignDetail) => void;
  notify: Notify;
};

// campaign-এর product list: কোন product, campaign-এ কত দাম, কতগুলো stock
export default function CampaignProducts({ campaign, products, token, onSaved, notify }: CampaignProductsProps) {
  const [items, setItems] = useState<AdminCampaignItem[]>(campaign.items); // save-এর আগে এখানে বদলায়
  const [pick, setPick] = useState(""); // যোগ করার জন্য বেছে নেওয়া product-এর id
  const [saving, setSaving] = useState(false);

  const available = products.filter((product) => !items.some((item) => item.productId === product.id)); // এখনো যোগ হয়নি

  // বেছে নেওয়া product যোগ — শুরুতে ১০% কম দাম
  function addProduct() {
    const product = products.find((p) => p.id === pick);
    if (!product) return;
    setItems([
      ...items,
      {
        productId: product.id,
        title: product.title,
        image: product.image,
        regularPrice: product.price,
        dealPrice: Math.max(1, Math.round(product.price * 0.9)),
        stockLimit: 100,
        soldCount: 0,
      },
    ]);
    setPick("");
  }

  // একটা সারির একটা সংখ্যা বদলানো
  function update(index: number, field: "dealPrice" | "stockLimit" | "soldCount", value: number) {
    setItems(items.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  }

  // পুরো list backend-এ save (আগেরটা মুছে নতুনটা বসে)
  async function save() {
    setSaving(true);
    try {
      const saved = await callBackend<AdminCampaignDetail>(`/admin/campaigns/${campaign.id}/products`, {
        method: "PUT",
        token,
        body: {
          items: items.map(({ productId, dealPrice, stockLimit, soldCount }) => ({ productId, dealPrice, stockLimit, soldCount })),
        },
      });
      onSaved(saved);
      notify("ok", `Saved ${saved.items.length} products for "${saved.name}".`);
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Could not save the products.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-line p-5">
      <h2 className="text-lg font-bold">Products in “{campaign.name}”</h2>

      {items.length === 0 && <p className="text-sm text-muted">No products yet. Add one below.</p>}
      {items.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs text-muted">
              <tr>
                <th className="py-2">Product</th>
                <th>Normal price</th>
                <th>Campaign price</th>
                <th>Off</th>
                <th>Stock</th>
                <th>Sold</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={item.productId} className="border-t border-line">
                  <td className="py-2">
                    <span className="flex items-center gap-2">
                      <Image src={item.image} alt="" width={28} height={28} unoptimized />
                      <span className="line-clamp-1 max-w-[220px]">{item.title}</span>
                    </span>
                  </td>
                  <td>{formatPrice(item.regularPrice)}</td>
                  <td>
                    <input
                      type="number"
                      min={1}
                      max={item.regularPrice}
                      value={item.dealPrice}
                      onChange={(event) => update(index, "dealPrice", Number(event.target.value))}
                      className="w-24 rounded border border-line px-2 py-1"
                      aria-label={`Campaign price for ${item.title}`}
                    />
                  </td>
                  <td className="text-accent-600">-{discountPercent(item.dealPrice, item.regularPrice)}%</td>
                  <td>
                    <input
                      type="number"
                      min={1}
                      value={item.stockLimit}
                      onChange={(event) => update(index, "stockLimit", Number(event.target.value))}
                      className="w-20 rounded border border-line px-2 py-1"
                      aria-label={`Campaign stock for ${item.title}`}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min={0}
                      value={item.soldCount}
                      onChange={(event) => update(index, "soldCount", Number(event.target.value))}
                      className="w-20 rounded border border-line px-2 py-1"
                      aria-label={`Sold count for ${item.title}`}
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => setItems(items.filter((_, i) => i !== index))}
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* নতুন product যোগ */}
      <div className="flex flex-wrap items-end gap-2">
        <label className="block min-w-[260px] flex-1 text-sm font-medium">
          Add a product
          <select className={fieldClass} value={pick} onChange={(event) => setPick(event.target.value)}>
            <option value="">Choose a product…</option>
            {available.map((product) => (
              <option key={product.id} value={product.id}>
                {product.title} — {formatPrice(product.price)}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={addProduct}
          disabled={!pick}
          className="rounded-lg border border-brand-600 px-4 py-2 text-sm font-bold text-brand-600 disabled:opacity-50"
        >
          Add
        </button>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save products"}
        </button>
      </div>
    </section>
  );
}
