"use client"; // token, list, form — সব browser-এ চলে

import Link from "next/link";
import { useState, type FormEvent } from "react";

import StatusBadge from "@/components/campaign/StatusBadge";
import { callBackend } from "@/lib/backend";
import { formatDateTime } from "@/lib/dates";
import type { Campaign, Product, Voucher } from "@/types";

import { campaignToPayload, fieldClass, smallButton, type AdminCampaignDetail, type CampaignPayload } from "./admin-helpers";
import AiCampaignAssistant from "./AiCampaignAssistant";
import CampaignForm from "./CampaignForm";
import CampaignProducts from "./CampaignProducts";
import VoucherManager from "./VoucherManager";

// campaign-এর ধরনের ছোট নাম
const typeLabels = { MEGA_SALE: "Mega sale", FLASH_SALE: "Flash sale", THEME_WEEK: "Theme week" } as const;

// Admin page: campaign আর voucher বানানো, বদলানো, মুছে ফেলা — সব backend-এর admin API দিয়ে (token লাগে)
export default function CampaignAdmin() {
  const [token, setToken] = useState(""); // admin token (browser-এ save হয় না)
  const [ready, setReady] = useState(false); // token ঠিক হলে true
  const [loading, setLoading] = useState(false);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [products, setProducts] = useState<Product[]>([]); // campaign-এ যোগ করার জন্য
  const [editing, setEditing] = useState<AdminCampaignDetail | "new" | null>(null); // এখন কোনটা form-এ খোলা
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null); // উপরের message

  const notify = (kind: "ok" | "error", text: string) => setNotice({ kind, text });
  const errorText = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong.");

  // campaign আর voucher-এর list নতুন করে আনা
  async function loadLists(adminToken = token) {
    const [campaignList, voucherList] = await Promise.all([
      callBackend<Campaign[]>("/admin/campaigns", { token: adminToken }),
      callBackend<Voucher[]>("/admin/vouchers", { token: adminToken }),
    ]);
    setCampaigns(campaignList);
    setVouchers(voucherList);
  }

  // token দিয়ে admin খোলা (token ভুল হলে backend 401 দেয়)
  async function openAdmin(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setNotice(null);
    try {
      await loadLists(token);
      setProducts(await callBackend<Product[]>("/products"));
      setReady(true);
    } catch (error) {
      notify("error", errorText(error));
    } finally {
      setLoading(false);
    }
  }

  // edit-এর জন্য একটা campaign পুরোটা (product-সহ) আনা
  async function openEditor(id: string) {
    try {
      setEditing(await callBackend<AdminCampaignDetail>(`/admin/campaigns/${id}`, { token }));
      setNotice(null);
    } catch (error) {
      notify("error", errorText(error));
    }
  }

  // এক click-এ বদল (demo-র জন্য): এখনই শুরু, এখনই শেষ, চালু/বন্ধ
  async function quickChange(campaign: Campaign, patch: Partial<CampaignPayload>, message: string) {
    try {
      await callBackend(`/admin/campaigns/${campaign.id}`, {
        method: "PUT",
        token,
        body: { ...campaignToPayload(campaign), ...patch },
      });
      await loadLists();
      notify("ok", message);
    } catch (error) {
      notify("error", errorText(error));
    }
  }

  async function deleteCampaign(campaign: Campaign) {
    if (!window.confirm(`Delete "${campaign.name}"? Its product list will be removed too.`)) return;
    try {
      await callBackend(`/admin/campaigns/${campaign.id}`, { method: "DELETE", token });
      if (editing !== "new" && editing?.id === campaign.id) setEditing(null);
      await loadLists();
      notify("ok", `"${campaign.name}" deleted.`);
    } catch (error) {
      notify("error", errorText(error));
    }
  }

  // token দেওয়ার আগে শুধু token-এর form
  if (!ready) {
    return (
      <form onSubmit={openAdmin} className="mt-6 max-w-md space-y-3">
        <label className="block text-sm font-medium">
          Admin access token
          <input
            className={fieldClass}
            type="password"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        <p className="text-xs text-muted">The same ADMIN_API_TOKEN as in backend/.env. It is not saved in the browser.</p>
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {loading ? "Opening..." : "Open campaign manager"}
        </button>
        {notice && <p className="text-sm text-red-600">{notice.text}</p>}
      </form>
    );
  }

  return (
    <div className="mt-6 space-y-6">
      {/* সফল/ব্যর্থ message */}
      {notice && (
        <p
          role="status"
          className={`rounded-lg px-4 py-2 text-sm ${notice.kind === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}
        >
          {notice.text}
        </p>
      )}

      {/* AI Campaign Assistant: সাধারণ ভাষায় লিখলে AI নিজে product খুঁজে draft বানায় */}
      <AiCampaignAssistant
        token={token}
        notify={notify}
        onCreated={async (id) => {
          await loadLists(); // নতুন draft list-এ
          await openEditor(id); // নিচে edit form-এ খোলা, যাতে admin দেখে ঠিক করতে পারে
        }}
      />

      {/* campaign-এর list */}
      <section className="space-y-3 rounded-xl border border-line p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Campaigns</h2>
          <button
            type="button"
            onClick={() => setEditing("new")}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700"
          >
            + New campaign
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="text-xs text-muted">
              <tr>
                <th className="py-2">Campaign</th>
                <th>Type</th>
                <th>Status</th>
                <th>Starts</th>
                <th>Ends</th>
                <th>Products</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((campaign) => (
                <tr key={campaign.id} className="border-t border-line align-top">
                  <td className="py-2">
                    <b>{campaign.name}</b>
                    <p className="text-xs text-muted">/campaign/{campaign.slug}</p>
                  </td>
                  <td className="text-xs">{typeLabels[campaign.type]}</td>
                  <td>
                    <StatusBadge status={campaign.status} />
                  </td>
                  <td className="text-xs">{formatDateTime(campaign.startsAt)}</td>
                  <td className="text-xs">{formatDateTime(campaign.endsAt)}</td>
                  <td>{campaign.productCount ?? 0}</td>
                  <td className="space-x-1 whitespace-nowrap">
                    <button type="button" className={smallButton} onClick={() => openEditor(campaign.id)}>
                      Edit
                    </button>
                    <Link href={`/campaign/${campaign.slug}`} target="_blank" className={smallButton}>
                      Open
                    </Link>
                    {campaign.status === "UPCOMING" && (
                      <button
                        type="button"
                        className={smallButton}
                        onClick={() =>
                          quickChange(
                            campaign,
                            { startsAt: new Date(Date.now() - 60_000).toISOString() },
                            `"${campaign.name}" is live now.`,
                          )
                        }
                      >
                        Start now
                      </button>
                    )}
                    {campaign.status === "LIVE" && (
                      <button
                        type="button"
                        className={smallButton}
                        onClick={() => quickChange(campaign, { endsAt: new Date().toISOString() }, `"${campaign.name}" has ended.`)}
                      >
                        End now
                      </button>
                    )}
                    <button
                      type="button"
                      className={smallButton}
                      onClick={() =>
                        quickChange(
                          campaign,
                          { isActive: !campaign.isActive },
                          `"${campaign.name}" ${campaign.isActive ? "turned off" : "turned on"}.`,
                        )
                      }
                    >
                      {campaign.isActive ? "Turn off" : "Turn on"}
                    </button>
                    <button type="button" className={`${smallButton} text-red-600`} onClick={() => deleteCampaign(campaign)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* campaign-এর form (নতুন বা edit) */}
      {editing && (
        <CampaignForm
          key={editing === "new" ? "new" : editing.id}
          initial={editing === "new" ? null : editing}
          token={token}
          notify={notify}
          onCancel={() => setEditing(null)}
          onSaved={async (saved) => {
            await loadLists();
            await openEditor(saved.id); // save-এর পর product যোগ করা যায়
            notify("ok", `"${saved.name}" saved. Now you can add its products below.`);
          }}
        />
      )}

      {/* campaign-এর product (শুধু save হওয়া campaign-এ) */}
      {editing && editing !== "new" && (
        <CampaignProducts
          key={`${editing.id}-${editing.items.length}`}
          campaign={editing}
          products={products}
          token={token}
          notify={notify}
          onSaved={async (saved) => {
            setEditing(saved);
            await loadLists();
          }}
        />
      )}

      <VoucherManager vouchers={vouchers} campaigns={campaigns} token={token} notify={notify} onChanged={() => loadLists()} />
    </div>
  );
}
