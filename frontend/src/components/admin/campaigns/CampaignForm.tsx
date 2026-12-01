"use client"; // form-এর input আর submit — browser-এ চলে

import { useState, type FormEvent } from "react";

import { callBackend } from "@/lib/backend";
import type { Campaign, CampaignType } from "@/types";

import {
  backgroundPresets,
  fieldClass,
  fromInputDate,
  toInputDate,
  type AdminCampaignDetail,
  type CampaignPayload,
  type Notify,
} from "./admin-helpers";

type CampaignFormProps = {
  initial: AdminCampaignDetail | null; // null = নতুন campaign
  token: string;
  onSaved: (campaign: Campaign) => void;
  onCancel: () => void;
  notify: Notify;
};

// campaign বানানো বা বদলানোর form (নাম, banner-এর লেখা, রং, সময়)
export default function CampaignForm({ initial, token, onSaved, onCancel, notify }: CampaignFormProps) {
  const [background, setBackground] = useState(initial?.background ?? backgroundPresets[0].value); // banner-এর রং
  const [saving, setSaving] = useState(false);

  // নতুন campaign-এর জন্য শুরুর সময়: এখন থেকে ৭ দিন
  const [defaults] = useState(() => {
    const now = new Date();
    return { startsAt: toInputDate(now.toISOString()), endsAt: toInputDate(new Date(now.getTime() + 7 * 86400000).toISOString()) };
  });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim(); // input-এর লেখা

    const payload: CampaignPayload = {
      name: text("name"),
      slug: text("slug") || undefined, // খালি থাকলে backend নাম থেকে বানাবে
      type: text("type") as CampaignType,
      tag: text("tag"),
      title: text("title"),
      subtitle: text("subtitle"),
      description: text("description"),
      ctaLabel: text("ctaLabel") || "Shop Now",
      background,
      images: text("images")
        .split(",")
        .map((path) => path.trim())
        .filter(Boolean), // কমা দিয়ে আলাদা করা path → list
      startsAt: fromInputDate(text("startsAt")),
      endsAt: fromInputDate(text("endsAt")),
      isActive: form.get("isActive") === "on",
      showOnHome: form.get("showOnHome") === "on",
      sortOrder: Number(form.get("sortOrder") ?? 0),
    };

    setSaving(true);
    try {
      const saved = initial
        ? await callBackend<Campaign>(`/admin/campaigns/${initial.id}`, { method: "PUT", token, body: payload }) // update
        : await callBackend<Campaign>("/admin/campaigns", { method: "POST", token, body: payload }); // নতুন
      onSaved(saved);
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Could not save the campaign.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-line p-5">
      <h2 className="text-lg font-bold">{initial ? `Edit: ${initial.name}` : "New campaign"}</h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Campaign name
          <input className={fieldClass} name="name" defaultValue={initial?.name} placeholder="12.12 Grand Sale" required minLength={3} />
        </label>
        <label className="block text-sm font-medium">
          URL slug (optional)
          <input className={fieldClass} name="slug" defaultValue={initial?.slug} placeholder="12-12-grand-sale" />
        </label>
        <label className="block text-sm font-medium">
          Type
          <select className={fieldClass} name="type" defaultValue={initial?.type ?? "MEGA_SALE"}>
            <option value="MEGA_SALE">Mega sale (12.12, 11.11)</option>
            <option value="FLASH_SALE">Flash sale (homepage countdown)</option>
            <option value="THEME_WEEK">Theme week (electronics, grocery...)</option>
          </select>
        </label>
        <label className="block text-sm font-medium">
          Banner tag (small text)
          <input className={fieldClass} name="tag" defaultValue={initial?.tag} placeholder="EARLY ACCESS · LIVE NOW" required />
        </label>
        <label className="block text-sm font-medium">
          Banner title (big yellow)
          <input className={fieldClass} name="title" defaultValue={initial?.title} placeholder="12.12" required maxLength={20} />
        </label>
        <label className="block text-sm font-medium">
          Banner subtitle (big white)
          <input className={fieldClass} name="subtitle" defaultValue={initial?.subtitle} placeholder="GRAND SALE" required maxLength={30} />
        </label>
        <label className="block text-sm font-medium sm:col-span-2">
          Description (one line)
          <input
            className={fieldClass}
            name="description"
            defaultValue={initial?.description}
            placeholder="Up to 70% OFF · Extra vouchers · Free delivery"
            required
            maxLength={160}
          />
        </label>
        <label className="block text-sm font-medium">
          Button text
          <input className={fieldClass} name="ctaLabel" defaultValue={initial?.ctaLabel ?? "Shop Now"} maxLength={24} />
        </label>
        <label className="block text-sm font-medium">
          Banner order (small number shows first)
          <input className={fieldClass} name="sortOrder" type="number" min={0} max={999} defaultValue={initial?.sortOrder ?? 0} />
        </label>
        <label className="block text-sm font-medium">
          Starts at
          <input
            className={fieldClass}
            name="startsAt"
            type="datetime-local"
            defaultValue={initial ? toInputDate(initial.startsAt) : defaults.startsAt}
            required
          />
        </label>
        <label className="block text-sm font-medium">
          Ends at
          <input
            className={fieldClass}
            name="endsAt"
            type="datetime-local"
            defaultValue={initial ? toInputDate(initial.endsAt) : defaults.endsAt}
            required
          />
        </label>
        <label className="block text-sm font-medium sm:col-span-2">
          Banner images (paths separated by commas)
          <input
            className={fieldClass}
            name="images"
            defaultValue={(initial?.images ?? ["/images/mock/shopping-bags.svg", "/images/mock/wrapped-gift.svg"]).join(", ")}
          />
        </label>
      </div>

      {/* banner-এর রং বাছাই, পাশে ছোট preview */}
      <div className="flex flex-wrap items-end gap-3">
        <label className="block text-sm font-medium">
          Banner colour
          <select
            className={fieldClass}
            value={backgroundPresets.find((preset) => preset.value === background)?.value ?? ""}
            onChange={(event) => event.target.value && setBackground(event.target.value)}
          >
            {!backgroundPresets.some((preset) => preset.value === background) && <option value="">Custom</option>}
            {backgroundPresets.map((preset) => (
              <option key={preset.name} value={preset.value}>
                {preset.name}
              </option>
            ))}
          </select>
        </label>
        <div className="h-10 w-40 rounded-lg" style={{ background }} aria-label="Banner colour preview" />
      </div>

      <fieldset className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="isActive" defaultChecked={initial?.isActive ?? true} className="accent-violet-700" />
          Active (customers can see it)
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="showOnHome" defaultChecked={initial?.showOnHome ?? true} className="accent-violet-700" />
          Show in homepage banner while live
        </label>
      </fieldset>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {saving ? "Saving..." : initial ? "Save changes" : "Create campaign"}
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg border border-line px-5 py-2.5 text-sm font-semibold">
          Close
        </button>
      </div>
    </form>
  );
}
