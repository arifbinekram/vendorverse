"use client"; // voucher বানানো, চালু/বন্ধ, মুছে ফেলা — browser-এ চলে

import { useState, type FormEvent } from "react";

import StatusBadge from "@/components/campaign/StatusBadge";
import { callBackend } from "@/lib/backend";
import { formatPrice } from "@/lib/format";
import type { Campaign, Voucher, VoucherType } from "@/types";

import { fieldClass, fromInputDate, smallButton, toInputDate, voucherToPayload, type Notify, type VoucherPayload } from "./admin-helpers";

type VoucherManagerProps = {
  vouchers: Voucher[];
  campaigns: Campaign[]; // voucher কোন campaign-এর, বেছে নেওয়ার জন্য
  token: string;
  onChanged: () => Promise<void>; // বদলানোর পর list নতুন করে আনা
  notify: Notify;
};

// voucher-এর মান দেখানো: "৳150", "10% (max ৳1,000)", "Free shipping"
function describe(voucher: Voucher): string {
  if (voucher.type === "FREE_SHIPPING") return "Free shipping";
  if (voucher.type === "AMOUNT_OFF") return `${formatPrice(voucher.value)} off`;
  return `${voucher.value}% off${voucher.maxDiscount ? ` (max ${formatPrice(voucher.maxDiscount)})` : ""}`;
}

export default function VoucherManager({ vouchers, campaigns, token, onChanged, notify }: VoucherManagerProps) {
  const [type, setType] = useState<VoucherType>("AMOUNT_OFF"); // form-এ কোন ধরন বাছা আছে
  const [saving, setSaving] = useState(false);
  const [defaults] = useState(() => {
    const now = new Date();
    return { startsAt: toInputDate(now.toISOString()), endsAt: toInputDate(new Date(now.getTime() + 7 * 86400000).toISOString()) };
  });

  // নতুন voucher
  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const number = (name: string) => Number(form.get(name) ?? 0);
    const payload: VoucherPayload = {
      code: String(form.get("code") ?? "").trim().toUpperCase(),
      title: String(form.get("title") ?? "").trim(),
      type,
      value: type === "FREE_SHIPPING" ? 0 : number("value"),
      minSpend: number("minSpend"),
      maxDiscount: type === "PERCENT_OFF" && number("maxDiscount") > 0 ? number("maxDiscount") : null,
      totalQuantity: number("totalQuantity"),
      startsAt: fromInputDate(String(form.get("startsAt"))),
      endsAt: fromInputDate(String(form.get("endsAt"))),
      isActive: true,
      showOnHome: form.get("showOnHome") === "on",
      campaignId: String(form.get("campaignId") ?? "") || null,
    };
    setSaving(true);
    try {
      await callBackend("/admin/vouchers", { method: "POST", token, body: payload });
      formElement.reset();
      setType("AMOUNT_OFF");
      await onChanged();
      notify("ok", `Voucher ${payload.code} created.`);
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Could not create the voucher.");
    } finally {
      setSaving(false);
    }
  }

  // একটা field বদলে পুরো voucher update (চালু/বন্ধ, homepage-এ দেখানো)
  async function change(voucher: Voucher, patch: Partial<VoucherPayload>, message: string) {
    try {
      await callBackend(`/admin/vouchers/${voucher.id}`, { method: "PUT", token, body: { ...voucherToPayload(voucher), ...patch } });
      await onChanged();
      notify("ok", message);
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Could not update the voucher.");
    }
  }

  async function remove(voucher: Voucher) {
    if (!window.confirm(`Delete voucher ${voucher.code}?`)) return;
    try {
      await callBackend(`/admin/vouchers/${voucher.id}`, { method: "DELETE", token });
      await onChanged();
      notify("ok", `Voucher ${voucher.code} deleted.`);
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Could not delete the voucher.");
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-line p-5">
      <h2 className="text-lg font-bold">Vouchers</h2>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="py-2">Code</th>
              <th>Discount</th>
              <th>Min. spend</th>
              <th>Campaign</th>
              <th>Status</th>
              <th>Collected</th>
              <th>Used</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {vouchers.map((voucher) => (
              <tr key={voucher.id} className="border-t border-line align-top">
                <td className="py-2">
                  <b>{voucher.code}</b>
                  <p className="text-xs text-muted">{voucher.title}</p>
                </td>
                <td>{describe(voucher)}</td>
                <td>{formatPrice(voucher.minSpend)}</td>
                <td className="text-xs">{voucher.campaign?.name ?? "All products"}</td>
                <td>
                  <StatusBadge status={voucher.status} />
                </td>
                <td>
                  {voucher.claimedCount}/{voucher.totalQuantity}
                </td>
                <td>{voucher.usedCount}</td>
                <td className="space-x-1 whitespace-nowrap">
                  <button
                    type="button"
                    className={smallButton}
                    onClick={() => change(voucher, { isActive: !voucher.isActive }, `${voucher.code} ${voucher.isActive ? "turned off" : "turned on"}.`)}
                  >
                    {voucher.isActive ? "Turn off" : "Turn on"}
                  </button>
                  <button
                    type="button"
                    className={smallButton}
                    onClick={() =>
                      change(voucher, { showOnHome: !voucher.showOnHome }, `${voucher.code} ${voucher.showOnHome ? "removed from" : "added to"} the homepage.`)
                    }
                  >
                    {voucher.showOnHome ? "Hide from home" : "Show on home"}
                  </button>
                  <button type="button" className={`${smallButton} text-red-600`} onClick={() => remove(voucher)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* নতুন voucher-এর form */}
      <form onSubmit={handleCreate} className="space-y-3 rounded-lg bg-page p-4">
        <p className="text-sm font-bold">New voucher</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block text-sm font-medium">
            Code
            <input className={fieldClass} name="code" placeholder="WINTER200" required pattern="[A-Za-z0-9]{3,20}" />
          </label>
          <label className="block text-sm font-medium">
            Title shown to customers
            <input className={fieldClass} name="title" placeholder="৳200 OFF" required minLength={2} maxLength={40} />
          </label>
          <label className="block text-sm font-medium">
            Type
            <select className={fieldClass} value={type} onChange={(event) => setType(event.target.value as VoucherType)}>
              <option value="AMOUNT_OFF">Taka off</option>
              <option value="PERCENT_OFF">Percent off</option>
              <option value="FREE_SHIPPING">Free shipping</option>
            </select>
          </label>
          {type !== "FREE_SHIPPING" && (
            <label className="block text-sm font-medium">
              {type === "PERCENT_OFF" ? "Percent (1–100)" : "Taka off"}
              <input className={fieldClass} name="value" type="number" min={1} max={type === "PERCENT_OFF" ? 100 : 100000} required />
            </label>
          )}
          {type === "PERCENT_OFF" && (
            <label className="block text-sm font-medium">
              Max discount (৳, optional)
              <input className={fieldClass} name="maxDiscount" type="number" min={1} />
            </label>
          )}
          <label className="block text-sm font-medium">
            Minimum spend (৳)
            <input className={fieldClass} name="minSpend" type="number" min={0} defaultValue={0} required />
          </label>
          <label className="block text-sm font-medium">
            How many can collect
            <input className={fieldClass} name="totalQuantity" type="number" min={1} defaultValue={100} required />
          </label>
          <label className="block text-sm font-medium">
            Starts at
            <input className={fieldClass} name="startsAt" type="datetime-local" defaultValue={defaults.startsAt} required />
          </label>
          <label className="block text-sm font-medium">
            Ends at
            <input className={fieldClass} name="endsAt" type="datetime-local" defaultValue={defaults.endsAt} required />
          </label>
          <label className="block text-sm font-medium">
            Campaign
            <select className={fieldClass} name="campaignId" defaultValue="">
              <option value="">All products (no campaign)</option>
              {campaigns.map((campaign) => (
                <option key={campaign.id} value={campaign.id}>
                  {campaign.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="showOnHome" className="accent-violet-700" />
          Show on the homepage voucher card
        </label>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-accent-500 px-5 py-2 text-sm font-bold text-white hover:bg-accent-600 disabled:opacity-60"
        >
          {saving ? "Saving..." : "Create voucher"}
        </button>
      </form>
    </section>
  );
}
