"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

import CheckoutSummary from "@/components/campaign/CheckoutSummary"; // Marketing Campaign (Arif)
import { useCart } from "@/components/cart/CartProvider";
import { formatPrice } from "@/lib/format";
import { marketplaceRequest, type Customer, type Order, type SavedAddress } from "@/lib/marketplace";
import { getVisitorId } from "@/lib/visitor";
import AddressPinPicker from "@/components/map/AddressPinPicker";
import type { Coordinates } from "@/components/map/AddressPinMap";

export default function CheckoutPage() {
  const { items, clearCart } = useCart();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [accountNotice, setAccountNotice] = useState("");
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [voucherCode, setVoucherCode] = useState(""); // Marketing Campaign (Arif): apply করা voucher
  const [formValues, setFormValues] = useState({
    recipient: "",
    email: "",
    phone: "",
    addressLine: "",
    city: "",
    postalCode: "",
  });

  useEffect(() => {
    Promise.all([
      marketplaceRequest<Customer>("customers/me"),
      marketplaceRequest<SavedAddress[]>("customers/me/addresses"),
    ]).then(([customer, savedAddresses]) => {
      const defaultAddress = savedAddresses.find((address) => address.isDefault);
      setAddresses(savedAddresses);
      setSelectedAddressId(defaultAddress?.id ?? "");
      if (defaultAddress?.latitude != null && defaultAddress.longitude != null) {
        setCoordinates({ latitude: defaultAddress.latitude, longitude: defaultAddress.longitude });
      }
      setFormValues((current) => ({
        ...current,
        recipient: current.recipient || defaultAddress?.recipient || customer.name,
        email: current.email || customer.email,
        phone: current.phone || defaultAddress?.phone || "",
        addressLine: current.addressLine || defaultAddress?.addressLine || "",
        city: current.city || defaultAddress?.city || "",
        postalCode: current.postalCode || defaultAddress?.postalCode || "",
      }));
    }).catch((loadError: unknown) => {
      if (!(loadError instanceof Error) || !loadError.message.startsWith("Sign in to continue.")) {
        setAccountNotice("Could not load saved account details. You can still enter a delivery address.");
      }
    });
  }, []);

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (items.length === 0) return;
    if (!coordinates) {
      setError("Pin your delivery location on the map before placing the order.");
      return;
    }
    setError("");
    setIsSubmitting(true);
    try {
      const order = await marketplaceRequest<Order>("orders", {
        method: "POST",
        body: JSON.stringify({
          items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
          ...formValues,
          ...coordinates,
          ...(voucherCode ? { voucherCode, visitorId: getVisitorId() } : {}), // Marketing Campaign (Arif)
        }),
      });
      setPlacedOrder(order);
      clearCart();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not place your order.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (placedOrder) {
    return (
      <div className="page-container py-10">
        <section className="mx-auto max-w-xl rounded-2xl border border-line bg-white p-8 text-center shadow-sm">
          <p className="text-4xl" aria-hidden="true">✓</p>
          <h1 className="mt-3 text-2xl font-bold">Order placed</h1>
          <p className="mt-2 text-muted">Your order number is</p>
          <p className="mt-1 text-xl font-bold text-brand-700">{placedOrder.orderNumber}</p>
          <p className="mt-3">Pay {formatPrice(placedOrder.total)} by cash on delivery.</p>
          {placedOrder.discount > 0 && <p className="mt-1 text-sm text-emerald-700">Voucher {placedOrder.voucherCode} saved you {formatPrice(placedOrder.discount)}.</p>}
          <p className="mt-2 text-sm text-muted">
            {placedOrder.customerId
              ? "Your order is saved to your account. Track its progress anytime under My orders."
              : "Save your order number and use your checkout email to track this guest order."}
          </p>
          <Link
            href={placedOrder.customerId ? "/orders" : `/orders/lookup?orderNumber=${encodeURIComponent(placedOrder.orderNumber)}`}
            className="mt-6 inline-block rounded-lg bg-brand-600 px-5 py-3 font-semibold text-white"
          >
            {placedOrder.customerId ? "Track in My orders" : "Track order"}
          </Link>
        </section>
      </div>
    );
  }

  if (items.length === 0) {
    return <div className="page-container py-10"><p>Your cart is empty. <Link href="/" className="text-brand-700 underline">Continue shopping</Link></p></div>;
  }

  return (
    <div className="page-container py-8">
      <h1 className="text-2xl font-bold">Checkout</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <form onSubmit={submitOrder} className="space-y-4 rounded-xl border border-line bg-white p-5">
          <h2 className="text-lg font-bold">Delivery details</h2>
          {accountNotice && <p className="text-sm text-muted">{accountNotice}</p>}
          {addresses.length > 0 && (
            <label className="block text-sm font-medium">Use a saved address
              <select
                value={selectedAddressId}
                onChange={(event) => {
                  const id = event.target.value;
                  setSelectedAddressId(id);
                  const address = addresses.find((item) => item.id === id);
                  if (!address) {
                    setCoordinates(null);
                    return;
                  }
                  setFormValues((current) => ({
                    ...current,
                    recipient: address.recipient,
                    phone: address.phone,
                    addressLine: address.addressLine,
                    city: address.city,
                    postalCode: address.postalCode ?? "",
                  }));
                  setCoordinates(address.latitude != null && address.longitude != null
                    ? { latitude: address.latitude, longitude: address.longitude }
                    : null);
                }}
                className="mt-1 w-full rounded-lg border border-line px-3 py-2"
              >
                <option value="">Enter a new delivery address</option>
                {addresses.map((address) => <option key={address.id} value={address.id}>{address.label} · {address.addressLine}, {address.city}</option>)}
              </select>
            </label>
          )}
          <label className="block text-sm font-medium">Recipient name<input value={formValues.recipient} onChange={(event) => setFormValues({ ...formValues, recipient: event.target.value })} minLength={2} maxLength={100} required className="mt-1 w-full rounded-lg border border-line px-3 py-2" /></label>
          <label className="block text-sm font-medium">Email for guest order tracking<input value={formValues.email} onChange={(event) => setFormValues({ ...formValues, email: event.target.value })} type="email" maxLength={254} required className="mt-1 w-full rounded-lg border border-line px-3 py-2" /></label>
          <label className="block text-sm font-medium">Phone<input value={formValues.phone} onChange={(event) => setFormValues({ ...formValues, phone: event.target.value })} type="tel" minLength={7} maxLength={30} required className="mt-1 w-full rounded-lg border border-line px-3 py-2" /></label>
          <label className="block text-sm font-medium">Street address<input value={formValues.addressLine} onChange={(event) => setFormValues({ ...formValues, addressLine: event.target.value })} minLength={5} maxLength={240} required className="mt-1 w-full rounded-lg border border-line px-3 py-2" /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">City<input value={formValues.city} onChange={(event) => setFormValues({ ...formValues, city: event.target.value })} minLength={2} maxLength={100} required className="mt-1 w-full rounded-lg border border-line px-3 py-2" /></label>
            <label className="block text-sm font-medium">Postal code (optional)<input value={formValues.postalCode} onChange={(event) => setFormValues({ ...formValues, postalCode: event.target.value })} maxLength={20} className="mt-1 w-full rounded-lg border border-line px-3 py-2" /></label>
          </div>
          <AddressPinPicker coordinates={coordinates} onChange={setCoordinates} />
          <fieldset className="rounded-lg bg-page p-4">
            <legend className="font-semibold">Payment</legend>
            <label className="mt-2 flex items-center gap-2 text-sm"><input type="radio" name="payment" checked readOnly /> Cash on delivery</label>
            <p className="mt-1 text-xs text-muted">Online payments are not enabled yet.</p>
          </fieldset>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button disabled={isSubmitting} className="w-full rounded-lg bg-brand-600 px-4 py-3 font-bold text-white disabled:opacity-60">
            {isSubmitting ? "Placing order..." : "Place order"}
          </button>
        </form>
        {/* Marketing Campaign (Arif): campaign-এর দাম + voucher-সহ summary, হিসাব backend থেকে */}
        <CheckoutSummary items={items} voucherCode={voucherCode} onVoucherCodeChange={setVoucherCode} />
      </div>
    </div>
  );
}
