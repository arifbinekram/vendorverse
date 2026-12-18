import { formatPrice } from "@/lib/format";
import LiveTracking from "@/components/orders/LiveTracking";
import type { LiveSource, Order } from "@/lib/marketplace";
import { BadgeCheck, ClipboardList, Package, PackageCheck, Truck } from "lucide-react";

const statusLabels: Record<Order["status"], string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

const deliverySteps = [
  { status: "PENDING", label: "Order placed", detail: "We received your order.", icon: ClipboardList },
  { status: "CONFIRMED", label: "Order confirmed", detail: "The store confirmed your order.", icon: BadgeCheck },
  { status: "PROCESSING", label: "Preparing your order", detail: "Your items are being packed for dispatch.", icon: Package },
  { status: "SHIPPED", label: "On the way", detail: "The courier has your order.", icon: Truck },
  { status: "DELIVERED", label: "Delivered", detail: "Your order has been delivered.", icon: PackageCheck },
] as const;

export default function OrderCard({ order, liveSource }: { order: Order; liveSource?: LiveSource }) {
  const lastActiveStatus = order.status === "CANCELLED"
    ? [...order.statusHistory].reverse().find((event) => event.status !== "CANCELLED")?.status ?? "PENDING"
    : order.status;
  const currentStep = deliverySteps.findIndex((step) => step.status === lastActiveStatus);

  return (
    <article className="rounded-xl border border-line bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-bold">{order.orderNumber}</h2>
          <p className="mt-1 text-sm text-muted">{new Date(order.createdAt).toLocaleString()}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${
          order.status === "CANCELLED"
            ? "bg-red-50 text-red-700"
            : order.status === "DELIVERED"
              ? "bg-emerald-50 text-emerald-700"
              : "bg-brand-50 text-brand-700"
        }`}>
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
      <section className="mt-5 rounded-xl border border-line bg-page p-4" aria-label="Delivery progress">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">Delivery progress</h3>
          {order.status === "CANCELLED" && (
            <span className="text-sm font-semibold text-red-700">Order cancelled</span>
          )}
        </div>
        {order.status === "SHIPPED" && liveSource && (
          <div className="mt-4">
            <LiveTracking order={order} source={liveSource} />
          </div>
        )}
        <ol className="mt-4">
          {deliverySteps.map((step, index) => {
            const event = order.statusHistory.find((item) => item.status === step.status);
            const completed = index < currentStep
              || (order.status === "DELIVERED" && index === currentStep)
              || (order.status === "CANCELLED" && index <= currentStep);
            const active = order.status !== "CANCELLED"
              && order.status !== "DELIVERED"
              && index === currentStep;
            const Icon = step.icon;

            return (
              <li key={step.status} className="relative flex gap-3 pb-5 last:pb-0">
                {index < deliverySteps.length - 1 && (
                  <span className={`absolute left-4 top-8 h-full w-px ${
                    completed ? "bg-brand-300" : "bg-line"
                  }`} aria-hidden="true" />
                )}
                <span className={`relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border ${
                  completed || active
                    ? "border-brand-600 bg-brand-600 text-white"
                    : "border-line bg-white text-muted"
                }`}>
                  <Icon size={16} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <div className="flex flex-wrap justify-between gap-x-3">
                    <p className={`text-sm font-semibold ${active ? "text-brand-700" : ""}`}>
                      {step.label}
                    </p>
                    <span className="text-xs text-muted">
                      {event
                        ? new Date(event.createdAt).toLocaleString()
                        : active ? "In progress" : "Upcoming"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-muted">{step.detail}</p>
                </div>
              </li>
            );
          })}
        </ol>
        <div className="mt-4 border-t border-line pt-3">
          <h4 className="text-sm font-semibold">Courier tracking</h4>
          {order.trackingNumber || order.shippingCarrier ? (
            <p className="mt-1 break-words text-sm">
              {order.shippingCarrier ?? "Carrier pending"}
              {order.trackingNumber && <> · Tracking number <span className="font-semibold">{order.trackingNumber}</span></>}
            </p>
          ) : (
            <p className="mt-1 text-sm text-muted">Courier and tracking details will appear here when available.</p>
          )}
        </div>
      </section>
      {order.statusHistory.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-medium">Order activity and notes</summary>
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
