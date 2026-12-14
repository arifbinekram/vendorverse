"use client";

import { useState, type FormEvent } from "react";

import OrderCard from "@/components/orders/OrderCard";
import { marketplaceRequest, type Order } from "@/lib/marketplace";

const nextStatuses: Record<Order["status"], Order["status"][]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

export default function AdminOrdersPage() {
  const [token, setToken] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [riderLinks, setRiderLinks] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState("");

  async function loadOrders(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const result = await marketplaceRequest<Order[]>("orders/admin", {
        headers: { "x-admin-token": token },
      });
      setOrders(result);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }

  async function updateOrder(event: FormEvent<HTMLFormElement>, order: Order) {
    event.preventDefault();
    setError("");
    setNotice("");
    const form = new FormData(event.currentTarget);
    try {
      const updated = await marketplaceRequest<Order>(`orders/admin/${encodeURIComponent(order.id)}`, {
        method: "PATCH",
        headers: { "x-admin-token": token },
        body: JSON.stringify({
          status: String(form.get("status") ?? order.status),
          trackingNumber: String(form.get("trackingNumber") ?? ""),
          shippingCarrier: String(form.get("shippingCarrier") ?? ""),
          note: String(form.get("note") ?? ""),
        }),
      });
      setOrders((current) => current.map((item) => item.id === updated.id ? updated : item));
      setNotice(`Order ${updated.orderNumber} updated.`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not update the order.");
    }
  }

  async function createRiderLink(event: FormEvent<HTMLFormElement>, order: Order) {
    event.preventDefault();
    setError("");
    setNotice("");
    const form = new FormData(event.currentTarget);
    try {
      const result = await marketplaceRequest<{ token: string; riderName: string | null }>(
        `orders/admin/${encodeURIComponent(order.id)}/rider-link`,
        {
          method: "POST",
          headers: { "x-admin-token": token },
          body: JSON.stringify({ riderName: String(form.get("riderName") ?? "") }),
        },
      );
      setRiderLinks((current) => ({ ...current, [order.id]: `${window.location.origin}/rider/${result.token}` }));
      setOrders((current) => current.map((item) => item.id === order.id
        ? { ...item, tracking: { riderName: result.riderName, locationUpdatedAt: null, endedAt: null } }
        : item));
      setNotice(`Rider link created for ${order.orderNumber}. Any earlier link for this order no longer works.`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not create the rider link.");
    }
  }

  async function copyLink(orderId: string, link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(orderId);
      setTimeout(() => setCopiedId(""), 2000);
    } catch {
      setError("Could not copy automatically. Select the link and copy it manually.");
    }
  }

  return (
    <div className="page-container py-8">
      <h1 className="text-2xl font-bold">Order management</h1>
      <p className="mt-1 text-sm text-muted">Review orders, move them through fulfillment, and add shipping tracking details.</p>
      <form onSubmit={loadOrders} className="mt-5 flex flex-wrap gap-3 rounded-xl border border-line bg-white p-4">
        <label className="min-w-60 flex-1 text-sm font-medium">Admin access token
          <input type="password" value={token} onChange={(event) => setToken(event.target.value)} required autoComplete="current-password" className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
        </label>
        <button disabled={loading} className="self-end rounded-lg bg-brand-600 px-5 py-2.5 font-semibold text-white disabled:opacity-60">
          {loading ? "Loading..." : "Load orders"}
        </button>
      </form>
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <div className="mt-5 space-y-5">
        {orders.map((order) => (
          <section key={order.id} className="space-y-3">
            <OrderCard order={order} liveSource={{ kind: "admin", token }} />
            {(order.status === "PROCESSING" || order.status === "SHIPPED") && (
              <div className="rounded-xl border border-line bg-white p-4">
                <form onSubmit={(event) => createRiderLink(event, order)} className="flex flex-wrap items-end gap-3">
                  <label className="min-w-48 flex-1 text-sm font-medium">Rider name (optional)
                    <input name="riderName" maxLength={80} defaultValue={order.tracking?.riderName ?? ""} className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
                  </label>
                  <button disabled={!token} className="rounded-lg bg-brand-600 px-4 py-2 font-semibold text-white disabled:opacity-60">
                    {order.tracking && !order.tracking.endedAt ? "Create new rider link" : "Create rider link"}
                  </button>
                </form>
                <p className="mt-2 text-xs text-muted">
                  The rider opens this link on their phone and taps Start sharing once the order is Shipped. Creating a new link disables the old one.
                  {order.tracking?.locationUpdatedAt && ` Last rider ping: ${new Date(order.tracking.locationUpdatedAt).toLocaleTimeString()}.`}
                </p>
                {riderLinks[order.id] && (
                  <div className="mt-3 space-y-2 rounded-lg bg-page p-3">
                    <input readOnly value={riderLinks[order.id]} onFocus={(event) => event.currentTarget.select()} aria-label="Rider link" className="w-full rounded-lg border border-line bg-white px-3 py-2 text-xs" />
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => copyLink(order.id, riderLinks[order.id])} className="rounded-lg border border-brand-600 px-3 py-1.5 text-sm font-semibold text-brand-700 hover:bg-brand-50">
                        {copiedId === order.id ? "Copied" : "Copy link"}
                      </button>
                      <a href={`https://wa.me/?text=${encodeURIComponent(`Delivery ${order.orderNumber} - open this link and tap Start sharing: ${riderLinks[order.id]}`)}`} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold hover:bg-brand-50">
                        Send via WhatsApp
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )}
            <form onSubmit={(event) => updateOrder(event, order)} className="grid gap-3 rounded-xl border border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="text-sm font-medium">Next status
                <select name="status" defaultValue={order.status} className="mt-1 w-full rounded-lg border border-line px-3 py-2">
                  <option value={order.status}>{order.status}</option>
                  {nextStatuses[order.status].map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium">Carrier
                <input name="shippingCarrier" defaultValue={order.shippingCarrier ?? ""} maxLength={80} className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
              </label>
              <label className="text-sm font-medium">Tracking number
                <input name="trackingNumber" defaultValue={order.trackingNumber ?? ""} maxLength={120} className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
              </label>
              <label className="text-sm font-medium">Order note
                <input name="note" maxLength={240} placeholder="Optional update for the order history" className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
              </label>
              <button disabled={!token} className="rounded-lg border border-brand-600 px-4 py-2 font-semibold text-brand-700 hover:bg-brand-50 sm:col-span-2 lg:col-span-4">
                Save order update
              </button>
            </form>
          </section>
        ))}
      </div>
    </div>
  );
}
