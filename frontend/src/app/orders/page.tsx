"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import OrderCard from "@/components/orders/OrderCard";
import { marketplaceRequest, ORDER_REFRESH_INTERVAL_MS, type Order } from "@/lib/marketplace";

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [statusUpdate, setStatusUpdate] = useState("");
  const knownStatuses = useRef(new Map<string, Order["status"]>());
  const hasLoadedOrders = useRef(false);

  useEffect(() => {
    let active = true;
    async function refreshOrders() {
      try {
        const result = await marketplaceRequest<Order[]>("orders/mine");
        if (active) {
          if (hasLoadedOrders.current) {
            const changedOrders = result.filter((order) => {
              const previousStatus = knownStatuses.current.get(order.id);
              return previousStatus !== undefined && previousStatus !== order.status;
            });
            if (changedOrders.length === 1) {
              const changedOrder = changedOrders[0];
              setStatusUpdate(`Order ${changedOrder.orderNumber} is now ${changedOrder.status.toLowerCase()}.`);
            } else if (changedOrders.length > 1) {
              setStatusUpdate(`${changedOrders.length} order statuses have changed.`);
            }
          }
          knownStatuses.current = new Map(result.map((order) => [order.id, order.status]));
          hasLoadedOrders.current = true;
          setOrders(result);
          setError("");
        }
      } catch (requestError) {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Could not refresh order updates.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void refreshOrders();
    const interval = window.setInterval(() => void refreshOrders(), ORDER_REFRESH_INTERVAL_MS);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  return (
    <div className="page-container py-8">
      <h1 className="text-2xl font-bold">My orders</h1>
      <p className="mt-1 text-sm text-muted">Delivery progress refreshes automatically every 30 seconds while this page is open.</p>
      {statusUpdate && <p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{statusUpdate}</p>}
      {loading && <p className="mt-4 text-muted">Loading orders...</p>}
      {error && <div className="mt-4 rounded-lg bg-white p-5"><p role="alert">{error}</p><Link href="/login" className="mt-2 inline-block text-brand-700 underline">Sign in</Link></div>}
      {!loading && !error && orders.length === 0 && <p className="mt-4 text-muted">No orders yet.</p>}
      <div className="mt-5 space-y-4">{orders.map((order) => <OrderCard key={order.id} order={order} liveSource={{ kind: "customer" }} />)}</div>
    </div>
  );
}
