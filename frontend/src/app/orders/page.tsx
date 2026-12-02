"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import OrderCard from "@/components/orders/OrderCard";
import { marketplaceRequest, type Order } from "@/lib/marketplace";

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    marketplaceRequest<Order[]>("orders/mine")
      .then(setOrders)
      .catch((requestError: unknown) => setError(requestError instanceof Error ? requestError.message : "Could not load orders."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page-container py-8">
      <h1 className="text-2xl font-bold">My orders</h1>
      {loading && <p className="mt-4 text-muted">Loading orders...</p>}
      {error && <div className="mt-4 rounded-lg bg-white p-5"><p role="alert">{error}</p><Link href="/login" className="mt-2 inline-block text-brand-700 underline">Sign in</Link></div>}
      {!loading && !error && orders.length === 0 && <p className="mt-4 text-muted">No orders yet.</p>}
      <div className="mt-5 space-y-4">{orders.map((order) => <OrderCard key={order.id} order={order} />)}</div>
    </div>
  );
}
