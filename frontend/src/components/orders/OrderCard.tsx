import { formatPrice } from "@/lib/format";
import type { Order } from "@/lib/marketplace";

const statusLabels: Record<Order["status"], string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export default function OrderCard({ order }: { order: Order }) {
  return (
    <article className="rounded-xl border border-line bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-bold">{order.orderNumber}</h2>
          <p className="mt-1 text-sm text-muted">{new Date(order.createdAt).toLocaleString()}</p>
        </div>
        <span className="rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700">
          {statusLabels[order.status]}
        </span>
      </div>
      <div className="mt-4 divide-y divide-line">
        {order.items.map((item) => (
          <div key={item.id} className="flex justify-between gap-4 py-2 text-sm">
            <span>{item.productTitle} × {item.quantity} <span className="text-muted">({item.storeName})</span></span>
            <span className="whitespace-nowrap">{formatPrice(item.unitPrice * item.quantity)}</span>
          </div>
        ))}
      </div>
      {/* Marketing Campaign (Arif): delivery charge আর voucher-এর ছাড়, যাতে মোটের হিসাব মেলে */}
      <div className="mt-3 space-y-1 text-sm">
        <div className="flex justify-between"><span>Shipping</span><span>{order.shippingFee === 0 ? "Free" : formatPrice(order.shippingFee)}</span></div>
        {order.discount > 0 && (
          <div className="flex justify-between text-emerald-700"><span>Voucher {order.voucherCode}</span><span>−{formatPrice(order.discount)}</span></div>
        )}
      </div>
      <div className="mt-3 flex justify-between border-t border-line pt-3 font-bold">
        <span>Total · COD</span><span>{formatPrice(order.total)}</span>
      </div>
      <p className="mt-2 text-sm text-muted">
        Deliver to {order.recipient}, {order.addressLine}, {order.city}
      </p>
      {(order.trackingNumber || order.shippingCarrier) && (
        <p className="mt-2 text-sm">
          Tracking: {order.shippingCarrier ?? "Carrier pending"} {order.trackingNumber ?? ""}
        </p>
      )}
      {order.statusHistory.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-medium">Order updates</summary>
          <ol className="mt-2 space-y-1 text-muted">
            {order.statusHistory.map((event) => (
              <li key={event.id}>
                {statusLabels[event.status]} · {new Date(event.createdAt).toLocaleString()}
                {event.note ? ` — ${event.note}` : ""}
              </li>
            ))}
          </ol>
        </details>
      )}
    </article>
  );
}
