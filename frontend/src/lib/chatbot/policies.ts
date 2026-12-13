// Vira chatbot — দোকানের নিয়ম (policy)। 
// ✅ এখানে শুধু সেই তথ্য আছে যা আসলেই code/database-এ আছে (যেমন ৳60 shipping, COD, ১৪ দিন return)।
// ✏️ আপনার team-এর আসল policy (refund কত দিনে ফেরত, hotline নম্বর ইত্যাদি) ঠিক হলে শুধু এই file বদলালেই bot নতুন কথা বলবে।

export const POLICIES = {
  shippingFeePerStore: 60, // backend/src/orders/orders.service.ts: SHIPPING_FEE_PER_STORE
  defaultReturnDays: 14, // prisma Product.returnDays-এর default
  // checkout page এখন শুধু Cash on Delivery চালু রেখেছে
  onlinePaymentEnabled: false,
  // team ঠিক করলে এখানে লিখুন, যেমন "রিফান্ড ৫–৭ কর্মদিবসে ফেরত আসে"
  refundTimelineEn: null as string | null,
  refundTimelineBn: null as string | null,
  supportEmail: null as string | null,
} as const;

export const ORDER_STATUS_TEXT: Record<string, { en: string; bn: string }> = {
  PENDING: { en: "Pending (we received your order and it is waiting for confirmation)", bn: "অপেক্ষমাণ (অর্ডার পেয়েছি, নিশ্চিতকরণের অপেক্ষায়)" },
  CONFIRMED: { en: "Confirmed", bn: "নিশ্চিত হয়েছে" },
  PROCESSING: { en: "Processing (the seller is preparing your parcel)", bn: "প্রস্তুত করা হচ্ছে (বিক্রেতা পার্সেল গোছাচ্ছেন)" },
  SHIPPED: { en: "Shipped (on the way to you)", bn: "পাঠানো হয়েছে (আপনার দিকে আসছে)" },
  DELIVERED: { en: "Delivered", bn: "ডেলিভারি হয়েছে" },
  CANCELLED: { en: "Cancelled", bn: "বাতিল হয়েছে" },
};

// bot-কে (Gemini) দেওয়া policy summary — সবসময় এই সত্য-তালিকা থেকেই উত্তর দিতে বলা হয়
export function policySummary(): string {
  const p = POLICIES;
  return [
    `PAYMENT: Cash on Delivery (COD) is available at checkout. ${p.onlinePaymentEnabled ? "Online payment is available." : "Online payment is NOT enabled yet."} Never ask for card numbers, PINs or OTPs.`,
    `DELIVERY: shipping fee is ৳${p.shippingFeePerStore} per store (seller) in the order. Products marked freeDelivery add no shipping fee. Delivery time is not guaranteed by the system; do not promise exact dates.`,
    `RETURNS: each product has its own returnDays (default ${p.defaultReturnDays} days). Use the product's returnDays and warranty fields when a product is discussed. ${p.refundTimelineEn ?? "Exact refund timing is NOT defined in the system — say the support team will confirm it; do not invent a number of days."}`,
    "ORDER TRACKING: statuses are PENDING → CONFIRMED → PROCESSING → SHIPPED → DELIVERED (or CANCELLED). Cancellation is only possible before the order is shipped and is done by the store team (the bot cannot cancel or change orders itself — tell the customer to contact support with the order number). Guests can look up an order on /orders/lookup with order number + email; logged-in customers see /orders.",
    "VOUCHERS: customers collect vouchers on /vouchers and enter the code at checkout; each voucher has a minimum spend and an end date.",
    "VV COINS: daily check-in gives 10 coins (50 on the 7th day of a streak).",
    "ACCOUNT: customers can sign up / log in, keep a wishlist and saved addresses.",
  ].join("\n");
}
