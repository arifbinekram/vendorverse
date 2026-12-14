"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import OrderCard from "@/components/orders/OrderCard";
import { marketplaceRequest, ORDER_REFRESH_INTERVAL_MS, type Order } from "@/lib/marketplace";

export default function GuestOrderLookupForm({ initialOrderNumber }: { initialOrderNumber: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [lookupParams, setLookupParams] = useState<{ orderNumber: string; email: string } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusUpdate, setStatusUpdate] = useState("");
  const knownStatus = useRef<Order["status"] | null>(null);

  useEffect(() => {
    if (!lookupParams) return;
    const { orderNumber, email } = lookupParams;

    let active = true;
    async function refreshOrder() {
      const query = new URLSearchParams({ orderNumber, email });
      try {
        const result = await marketplaceRequest<Order>(`orders/lookup?${query.toString()}`);
        if (active) {
          if (knownStatus.current && knownStatus.current !== result.status) {
            setStatusUpdate(`Your order status is now ${result.status.toLowerCase()}.`);
          }
          knownStatus.current = result.status;
          setOrder(result);
          setError("");
        }
      } catch (requestError) {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Could not refresh order updates.");
        }
      }
    }

    const interval = window.setInterval(() => void refreshOrder(), ORDER_REFRESH_INTERVAL_MS);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [lookupParams]);

  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOrder(null);
    setLookupParams(null);
    setStatusUpdate("");
    knownStatus.current = null;
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const params = {
      orderNumber: String(form.get("orderNumber") ?? ""),
      email: String(form.get("email") ?? ""),
    };
    const query = new URLSearchParams(params);
    try {
      const result = await marketplaceRequest<Order>(`orders/lookup?${query.toString()}`);
      setOrder(result);
      knownStatus.current = result.status;
      setLookupParams(params);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not find that order.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-container py-8">
      <h1 className="text-2xl font-bold">Track a guest order</h1>
      <form onSubmit={lookup} className="mt-5 grid max-w-2xl gap-4 rounded-xl border border-line bg-white p-5 sm:grid-cols-2">
        <label className="text-sm font-medium">Order number
          <input name="orderNumber" defaultValue={initialOrderNumber} minLength={8} maxLength={40} required className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
        </label>
        <label className="text-sm font-medium">Checkout email
          <input name="email" type="email" maxLength={254} required className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
        </label>
        <button disabled={loading} className="rounded-lg bg-brand-600 px-4 py-3 font-bold text-white disabled:opacity-60 sm:col-span-2">
          {loading ? "Looking up..." : "Find order"}
        </button>
      </form>
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      {order && (
        <div className="mt-5 max-w-3xl">
          {statusUpdate && <p role="status" className="mb-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{statusUpdate}</p>}
          <p className="mb-3 text-sm text-muted">Delivery progress refreshes automatically every 30 seconds while this page is open.</p>
          <OrderCard order={order} liveSource={lookupParams ? { kind: "guest", email: lookupParams.email } : undefined} />
        </div>
      )}
    </div>
  );
}
