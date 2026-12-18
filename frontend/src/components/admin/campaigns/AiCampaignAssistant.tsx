"use client"; // লেখা, button আর ফল — সব browser-এ

import { useState, type FormEvent } from "react";

import { callBackend } from "@/lib/backend";
import { formatDateTime } from "@/lib/dates";
import { formatPrice } from "@/lib/format";

import { fieldClass, smallButton } from "./admin-helpers";

// backend-এর উত্তর: কোন mode-এ হলো, AI কোন কোন tool ডেকেছে, আর কোন draft save হলো
type DraftResult = {
  mode: "gemini" | "offline"; // Gemini agent, নাকি সহজ নিয়মে
  model: string | null;
  note: string | null; // Gemini না পেলে কেন
  steps: { tool: string; input: Record<string, unknown>; output: string }[];
  campaign: {
    id: string;
    slug: string;
    name: string;
    title: string;
    subtitle: string;
    startsAt: string;
    endsAt: string;
    products: { productId: string; title: string; regularPrice: number; dealPrice: number; percentOff: number }[];
  };
};

// কয়েকটা উদাহরণ — চাপলেই box-এ বসে
const EXAMPLES = [
  "৫ দিনের একটা gadget sale বানাও, earbuds, smart watch আর power bank-এ ২০% ছাড়",
  "Weekend flash sale on sneakers and sarees, 30% off",
  "Kitchen week from today: 15% off cookware for 7 days",
];

type Props = {
  token: string; // admin token
  notify: (kind: "ok" | "error", text: string) => void;
  onCreated: (campaignId: string) => Promise<void>; // draft হলে list নতুন করে আনা আর edit-এ খোলা
};

// AI Campaign Assistant (Marketing Campaign, Arif): admin সাধারণ ভাষায় লেখে → backend-এর Gemini agent
// product খুঁজে campaign-এর draft বানায় (বন্ধ অবস্থায়) → admin দেখে "Turn on" করে
export default function AiCampaignAssistant({ token, notify, onCreated }: Props) {
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false); // AI কাজ করছে
  const [result, setResult] = useState<DraftResult | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault(); // page reload নয়
    setBusy(true);
    setResult(null);
    try {
      const draft = await callBackend<DraftResult>("/admin/ai/campaign-draft", { method: "POST", token, body: { prompt } });
      setResult(draft);
      await onCreated(draft.campaign.id); // নতুন draft list-এ আর নিচের edit form-এ
      notify("ok", `Draft "${draft.campaign.name}" saved (switched off). Review it below, then press "Turn on".`);
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "The AI could not make a draft.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-brand-200 bg-brand-50/40 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">✨ AI Campaign Assistant</h2>
        <p className="text-xs text-muted">Gemini agent · searches the store itself · saves a draft that stays off until you turn it on</p>
      </div>

      <form onSubmit={submit} className="space-y-2">
        <textarea
          className={fieldClass}
          rows={3}
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Describe the campaign in English or Bangla, e.g. which products, how much off, how many days"
          minLength={5}
          maxLength={500}
          required
          aria-label="Campaign request for the AI"
        />
        <div className="flex flex-wrap gap-1.5">
          {EXAMPLES.map((example) => (
            <button key={example} type="button" className={`${smallButton} text-xs`} onClick={() => setPrompt(example)}>
              {example}
            </button>
          ))}
        </div>
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {busy ? "AI is working… (searching products)" : "Create draft with AI"}
        </button>
      </form>

      {result && (
        <div className="space-y-3 rounded-lg border border-line bg-white p-4 text-sm">
          {/* কোন mode-এ হলো */}
          <p>
            <span
              className={`mr-2 rounded-full px-2 py-0.5 text-xs font-bold ${result.mode === "gemini" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}
            >
              {result.mode === "gemini" ? `Gemini agent · ${result.model}` : "Rule-based (offline)"}
            </span>
            {result.note && <span className="text-xs text-muted">{result.note}</span>}
          </p>

          {/* AI নিজে কোন tool কোন ক্রমে ডেকেছে — "agentic" অংশটা এখানে দেখা যায় */}
          <div>
            <p className="font-semibold">{result.mode === "gemini" ? "What the AI did" : "What the rule-based planner did"}</p>
            <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-xs">
              {result.steps.map((step, i) => (
                <li key={i}>
                  <code>{step.tool}</code>({Object.keys(step.input).length ? JSON.stringify(step.input).slice(0, 90) : ""}) → {step.output}
                </li>
              ))}
            </ol>
          </div>

          {/* save হওয়া draft */}
          <div>
            <p className="font-semibold">
              Draft: {result.campaign.name} — &ldquo;{result.campaign.title}&rdquo; · {result.campaign.subtitle}
            </p>
            <p className="text-xs text-muted">
              {formatDateTime(result.campaign.startsAt)} → {formatDateTime(result.campaign.endsAt)} · /campaign/{result.campaign.slug} · switched off
            </p>
            <table className="mt-2 w-full text-left text-xs">
              <thead className="text-muted">
                <tr>
                  <th className="py-1">Product</th>
                  <th>Regular</th>
                  <th>Campaign price</th>
                  <th>Off</th>
                </tr>
              </thead>
              <tbody>
                {result.campaign.products.map((product) => (
                  <tr key={product.productId} className="border-t border-line">
                    <td className="py-1">{product.title}</td>
                    <td>{formatPrice(product.regularPrice)}</td>
                    <td className="font-semibold text-accent-600">{formatPrice(product.dealPrice)}</td>
                    <td>{product.percentOff}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
