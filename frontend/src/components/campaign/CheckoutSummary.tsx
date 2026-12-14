"use client"; // cart বা voucher বদলালেই নতুন হিসাব আনতে হয় — browser-এ চলে

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

import type { CartItem } from "@/components/cart/CartProvider";
import { callBackend } from "@/lib/backend";
import { formatPrice } from "@/lib/format";
import { useVoucherWallet } from "@/lib/useVoucherWallet";
import { getVisitorId } from "@/lib/visitor";
import type { CheckoutQuote, Voucher } from "@/types";

type CheckoutSummaryProps = {
  items: CartItem[]; // cart-এর product আর সংখ্যা
  voucherCode: string; // এখন apply করা voucher (checkout page এটাই order-এর সাথে পাঠায়)
  onVoucherCodeChange: (code: string) => void;
};

// Checkout-এর ডান পাশের "Order summary" — Marketing Campaign (Arif)।
// দাম browser-এ হিসাব হয় না: backend-এর /checkout/quote campaign-এর দাম, delivery আর voucher-এর ছাড় হিসাব করে দেয়,
// order place করার সময়ও backend ঠিক একই নিয়মে হিসাব করে — তাই এখানে যা দেখায়, order-এ তা-ই হয়।
export default function CheckoutSummary({ items, voucherCode, onVoucherCodeChange }: CheckoutSummaryProps) {
  // কোন cart + voucher-এর জন্য হিসাব চাই (এটা বদলালেই নতুন request)
  const requestKey = JSON.stringify([items.map(({ product, quantity }) => [product.id, quantity]), voucherCode]);
  const [result, setResult] = useState<{ key: string; quote?: CheckoutQuote; error?: string } | null>(null);
  const [typed, setTyped] = useState(""); // voucher-এর box-এ লেখা
  const [rejected, setRejected] = useState<{ code: string; message: string } | null>(null); // ভুল voucher-এর কারণ
  const [liveVouchers, setLiveVouchers] = useState<Voucher[]>([]); // এখন চলমান voucher
  const { collected } = useVoucherWallet(); // এই browser কোনগুলো collect করেছে

  // চলমান voucher-এর list (collect করাগুলো chip হিসেবে দেখাতে)
  useEffect(() => {
    let cancelled = false;
    callBackend<Voucher[]>("/vouchers")
      .then((list) => {
        if (!cancelled) setLiveVouchers(list);
      })
      .catch(() => {}); // না পেলে শুধু code লেখার box থাকে
    return () => {
      cancelled = true;
    };
  }, []);

  // cart বা voucher বদলালে backend থেকে নতুন হিসাব
  useEffect(() => {
    let cancelled = false;
    const [lines, code] = JSON.parse(requestKey) as [[string, number][], string];
    callBackend<CheckoutQuote>("/checkout/quote", {
      method: "POST",
      body: {
        items: lines.map(([productId, quantity]) => ({ productId, quantity })),
        visitorId: getVisitorId(), // voucher এই browser collect করেছে কিনা দেখতে
        ...(code ? { voucherCode: code } : {}),
      },
    })
      .then((quote) => {
        if (cancelled) return;
        setResult({ key: requestKey, quote });
        if (code && quote.voucherError) {
          setRejected({ code, message: quote.voucherError }); // কেন চলল না, সেটা দেখাই
          onVoucherCodeChange(""); // ভুল voucher order-এর সাথে যাবে না
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) setResult({ key: requestKey, error: error instanceof Error ? error.message : "Could not load prices." });
      });
    return () => {
      cancelled = true;
    };
  }, [requestKey, onVoucherCodeChange]);

  // voucher apply করা (box থেকে বা chip থেকে)
  function apply(code: string) {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setRejected(null);
    setTyped("");
    onVoucherCodeChange(clean);
  }

  function submitCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // page reload নয়
    apply(typed);
  }

  const loading = result?.key !== requestKey; // নতুন হিসাব আসছে
  const quote = result?.quote;
  const myVouchers = liveVouchers.filter((voucher) => collected.includes(voucher.id)); // collect করা চলমান voucher
  const campaignSaving = (quote?.lines ?? []).reduce(
    (sum, line) => (line.available ? sum + (line.regularPrice - line.unitPrice) * line.quantity : sum),
    0,
  ); // campaign-এর দামে মোট কত বাঁচল

  return (
    <aside className="h-fit rounded-xl border border-line bg-white p-5" aria-busy={loading}>
      <h2 className="font-bold">Order summary</h2>

      {result?.error && !quote && <p role="alert" className="mt-3 text-sm text-red-700">{result.error}</p>}
      {!quote && !result?.error && <p className="mt-3 text-sm text-muted">Calculating prices...</p>}

      {quote && (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          {/* প্রতিটা product-এর লাইন */}
          {quote.lines.map((line) =>
            line.available ? (
              <div key={line.productId} className="mt-3 text-sm">
                <div className="flex justify-between gap-3">
                  <span>
                    {line.title} × {line.quantity}
                  </span>
                  <span className="whitespace-nowrap">{formatPrice(line.lineTotal)}</span>
                </div>
                {line.campaignName && (
                  <p className="mt-0.5 text-xs text-accent-600">
                    ⚡ {line.campaignName}: {formatPrice(line.unitPrice)} each{" "}
                    <span className="text-muted line-through">{formatPrice(line.regularPrice)}</span>
                  </p>
                )}
                {!line.inStock && <p className="mt-0.5 text-xs text-red-700">Not enough stock — lower the quantity in your cart.</p>}
              </div>
            ) : (
              <p key={line.productId} className="mt-3 text-sm text-red-700">
                One item is no longer available. Please remove it from your <Link href="/cart" className="underline">cart</Link>.
              </p>
            ),
          )}

          {/* Voucher */}
          <div className="mt-4 border-t border-line pt-4">
            <p className="text-sm font-semibold">Voucher</p>
            {quote.voucher ? (
              <div className="mt-2 flex items-center justify-between rounded-lg border border-dashed border-emerald-400 bg-emerald-50 px-3 py-2 text-sm">
                <span>
                  <b>{quote.voucher.code}</b> applied · {quote.voucher.title}
                </span>
                <button type="button" onClick={() => onVoucherCodeChange("")} className="font-semibold text-red-700 hover:underline">
                  Remove
                </button>
              </div>
            ) : (
              <>
                <form onSubmit={submitCode} className="mt-2 flex gap-2">
                  <input
                    value={typed}
                    onChange={(event) => setTyped(event.target.value)}
                    placeholder="Enter voucher code"
                    aria-label="Voucher code"
                    maxLength={20}
                    className="min-w-0 flex-1 rounded-lg border border-line px-3 py-2 text-sm uppercase"
                  />
                  <button type="submit" className="rounded-lg bg-accent-500 px-3 py-2 text-sm font-bold text-white hover:bg-accent-600">
                    Apply
                  </button>
                </form>
                {myVouchers.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {myVouchers.map((voucher) => (
                      <button
                        key={voucher.id}
                        type="button"
                        onClick={() => apply(voucher.code)}
                        title={voucher.condition}
                        className="rounded-full border border-accent-400 bg-accent-50 px-2.5 py-1 text-xs font-semibold text-accent-600 hover:bg-accent-100"
                      >
                        {voucher.code} · {voucher.title}
                      </button>
                    ))}
                  </div>
                )}
                {rejected && (
                  <p role="alert" className="mt-2 text-xs text-red-700">
                    {rejected.code}: {rejected.message}{" "}
                    {rejected.message.startsWith("Collect") && (
                      <Link href="/vouchers" className="font-semibold underline">
                        Go to Vouchers
                      </Link>
                    )}
                  </p>
                )}
              </>
            )}
          </div>

          {/* মোট হিসাব */}
          <div className="mt-4 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatPrice(quote.subtotal)}</span>
            </div>
            <div className="mt-2 flex justify-between">
              <span>Shipping</span>
              <span>{quote.shippingFee === 0 ? "Free" : formatPrice(quote.shippingFee)}</span>
            </div>
            {quote.discount > 0 && (
              <div className="mt-2 flex justify-between text-emerald-700">
                <span>Voucher discount</span>
                <span>−{formatPrice(quote.discount)}</span>
              </div>
            )}
            <div className="mt-3 flex justify-between border-t border-line pt-3 text-base font-bold">
              <span>Total</span>
              <span>{formatPrice(quote.total)}</span>
            </div>
            {campaignSaving > 0 && (
              <p className="mt-2 text-xs font-semibold text-accent-600">You save {formatPrice(campaignSaving)} with campaign prices.</p>
            )}
            <p className="mt-2 text-xs text-muted">
              ৳60 per store without free delivery. Prices, stock and vouchers are checked again when you place the order.
            </p>
          </div>
        </div>
      )}
    </aside>
  );
}
