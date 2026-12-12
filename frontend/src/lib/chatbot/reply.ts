// Vira chatbot — উত্তর বানানো।
// ধাপ: (১) message বুঝি → (২) database থেকে দরকারি তথ্য আনি → (৩) Gemini key থাকলে সেই তথ্য দিয়ে স্বাভাবিক উত্তর, না থাকলে/ব্যর্থ হলে নিজেরই বানানো (template) উত্তর।
// দুই ক্ষেত্রেই উত্তর শুধু database/policy-র তথ্যের উপর দাঁড়ায় — bot নিজে থেকে দাম/stock বানায় না।

import type { Product } from "@/types";
import { detectIntents, extractOrderLookup, type Intent } from "./intent";
import { detectLanguage, formatTaka, toBanglaDigits, type Lang } from "./language";
import { ORDER_STATUS_TEXT, policySummary, POLICIES } from "./policies";
import { findMentionedProduct, searchProducts } from "./search";
import {
  backendConfigured,
  getAllProducts,
  getLiveVouchers,
  getOpenCampaigns,
  lookupGuestOrder,
  type CampaignInfo,
  type OrderInfo,
  type VoucherInfo,
} from "./store-data";

export type ChatTurn = { role: string; content: string };

export type SuggestedProduct = {
  id: string;
  slug: string;
  title: string;
  price: number;
  originalPrice: number;
  image: string;
  rating: number;
  store: string;
  freeDelivery: boolean;
  returnDays: number;
  inStock: boolean;
};

export type BotReply = {
  text: string;
  language: Lang;
  suggestions: SuggestedProduct[];
  usedAI: boolean;
};

type Facts = {
  intents: Intent[];
  lang: Lang;
  message: string;
  products: Product[]; // সবগুলো product (সীমিত নয়)
  matches: Product[]; // প্রশ্নের সাথে মিলেছে
  mentioned: Product | null; // নির্দিষ্ট একটা product-এর নাম বলেছে
  budget: number | null;
  vouchers: VoucherInfo[];
  campaigns: CampaignInfo[];
  order: OrderInfo | null;
  orderAsked: { orderNumber: string | null; email: string | null };
  orderLookupTried: boolean;
  backendUp: boolean;
};

const n = (value: number, lang: Lang) => (lang === "bn" ? toBanglaDigits(value) : String(value));

function toSuggestion(product: Product): SuggestedProduct {
  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    price: product.price,
    originalPrice: product.originalPrice,
    image: product.image,
    rating: product.rating,
    store: product.store,
    freeDelivery: Boolean(product.freeDelivery),
    returnDays: product.returnDays ?? POLICIES.defaultReturnDays,
    inStock: (product.stockQuantity ?? 0) > 0,
  };
}

// ---------- তথ্য জোগাড় ----------

async function gatherFacts(message: string, history: ChatTurn[], lang: Lang): Promise<Facts> {
  const intents = detectIntents(message);
  const products = await getAllProducts();
  // API_URL নেই, বা backend বন্ধ/খালি থাকলে products খালি আসে — তখন "পণ্য পাইনি" না বলে পরিষ্কার জানাই ডাটা যুক্ত নেই
  const backendUp = backendConfigured() && products.length > 0;

  // আগের message-এও order number/email থাকতে পারে ("আগে নম্বর দিয়েছি, এখন email দিলাম")
  const recentUser = history.filter((turn) => turn.role === "user").slice(-4).map((turn) => turn.content).join("\n");
  const orderAsked = extractOrderLookup(`${recentUser}\n${message}`);
  let order: OrderInfo | null = null;
  let orderLookupTried = false;
  if (orderAsked.orderNumber && orderAsked.email) {
    orderLookupTried = true;
    order = await lookupGuestOrder(orderAsked.orderNumber, orderAsked.email);
  }

  const wantsProducts = intents.includes("product") || intents.includes("warranty") || intents.includes("return") || intents.includes("other");
  const search = wantsProducts ? searchProducts(products, message) : null;
  const mentioned = findMentionedProduct(products, message);

  const [vouchers, campaigns] = await Promise.all([
    intents.includes("voucher") || intents.includes("campaign") ? getLiveVouchers() : Promise.resolve([]),
    intents.includes("campaign") ? getOpenCampaigns() : Promise.resolve([]),
  ]);

  return {
    intents,
    lang,
    message,
    products,
    matches: mentioned ? [mentioned] : (search?.keywords.length || search?.maxPrice || search?.wantsBest || search?.wantsCheap ? search.products : []),
    mentioned,
    budget: search?.maxPrice ?? null,
    vouchers,
    campaigns,
    order,
    orderAsked,
    orderLookupTried,
    backendUp,
  };
}

// ---------- Gemini-র জন্য "সত্য তথ্য" লেখা ----------

function productLine(product: Product): string {
  return `- ${product.title} | price ৳${product.price} (was ৳${product.originalPrice}) | rating ${product.rating}/5 (${product.reviews} reviews, ${product.sold} sold) | store: ${product.store}, ${product.location} | stock: ${(product.stockQuantity ?? 0) > 0 ? `${product.stockQuantity} available` : "OUT OF STOCK"} | freeDelivery: ${product.freeDelivery ? "yes" : "no"} | returnDays: ${product.returnDays ?? POLICIES.defaultReturnDays} | warranty: ${product.warranty ?? "not specified"} | category: ${product.categoryName ?? product.category} | link: /products/${product.slug}`;
}

function buildContext(facts: Facts): string {
  const parts: string[] = [`STORE POLICIES:\n${policySummary()}`];

  if (facts.matches.length > 0) {
    parts.push(`MATCHING PRODUCTS FROM DATABASE (only recommend from these; they are the real catalog):\n${facts.matches.map(productLine).join("\n")}`);
  } else if (facts.intents.includes("product")) {
    const categories = [...new Set(facts.products.map((p) => p.categoryName ?? p.category))].slice(0, 20).join(", ");
    parts.push(`NO PRODUCT MATCHED the customer's request${facts.budget ? ` within ৳${facts.budget}` : ""}. Store categories: ${categories || "unknown"}. Say honestly that nothing matched and suggest nearby categories.`);
  }
  if (facts.mentioned) parts.push(`PRODUCT THE CUSTOMER MENTIONED:\n${productLine(facts.mentioned)}`);

  if (facts.vouchers.length > 0) {
    parts.push(`LIVE VOUCHERS:\n${facts.vouchers.slice(0, 8).map((v) => `- code ${v.code}: ${v.title}${v.condition ? ` (${v.condition})` : ""}, ends ${v.endsAt}`).join("\n")}`);
  } else if (facts.intents.includes("voucher")) parts.push("LIVE VOUCHERS: none right now.");
  if (facts.campaigns.length > 0) {
    parts.push(`CAMPAIGNS:\n${facts.campaigns.slice(0, 5).map((c) => `- ${c.name} (${c.title} ${c.subtitle}): ${c.description}; ${c.startsAt} → ${c.endsAt}; page /campaign/${c.slug}`).join("\n")}`);
  }

  if (facts.order) {
    const o = facts.order;
    parts.push(`VERIFIED ORDER (customer gave matching order number + email):\n- ${o.orderNumber}: status ${o.status}, payment ${o.paymentMethod}, total ৳${o.total} (shipping ৳${o.shippingFee}), tracking ${o.trackingNumber ?? "none yet"} ${o.shippingCarrier ?? ""}, placed ${o.createdAt}\n- items: ${o.items.map((i) => `${i.productTitle} x${i.quantity}`).join("; ")}\n- history: ${o.statusHistory.map((h) => `${h.status}@${h.createdAt}`).join(" → ")}`);
  } else if (facts.intents.includes("order")) {
    if (facts.orderLookupTried) parts.push("ORDER LOOKUP FAILED: no guest order matched that order number + email. Say so; suggest double-checking, or logging in at /login to see /orders if they ordered while logged in.");
    else parts.push("ORDER: no order verified yet. Ask for the order number (starts with VV-) AND the email used at checkout. Never guess an order status.");
  }
  if (!facts.backendUp) parts.push("NOTE: store database is not connected right now; say live data is unavailable.");
  return parts.join("\n\n");
}

const SYSTEM = `You are Vira, the friendly customer-support and shopping assistant of VendorVerse, a Bangladeshi multi-vendor online marketplace.
RULES:
- Reply in the customer's language: Bangla (বাংলা script) if they write Bangla or Banglish (Bangla in English letters), otherwise English. Keep it warm, short (max ~120 words) and easy to read aloud — no markdown tables, no long lists, no emojis spam.
- Use ONLY the facts in the CONTEXT block (products, prices, stock, policies, vouchers, orders). If a fact is missing, say you don't have it and offer to connect them to support. Never invent prices, stock, delivery dates, refund days or order statuses.
- When recommending products, name 1–3 from CONTEXT with price (use ৳) and one reason (rating, free delivery, discount, return days). Mention stock honestly.
- Never ask for passwords, card numbers, PINs or OTPs. For order help ask for order number + checkout email only.
- You cannot place, cancel, refund or edit orders yourself; explain the steps instead.
- Write prices as ৳1,799. Do not output product links; the app shows product cards separately.`;

async function askGemini(history: ChatTurn[], message: string, context: string, lang: Lang): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  try {
    const transcript = history.slice(-10).map((m) => `${m.role === "assistant" ? "Vira" : "Customer"}: ${m.content}`).join("\n");
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: "user", parts: [{ text: `CONTEXT (from the live store database):\n${context}\n\nRECENT CONVERSATION:\n${transcript}\n\nCustomer's latest message (reply language: ${lang === "bn" ? "Bangla" : "English"}):\n${message}` }] }],
        generationConfig: { temperature: 0.3, maxOutputTokens: 500 },
      }),
    });
    if (!response.ok) return null;
    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("").trim();
    return text || null;
  } catch {
    return null;
  }
}

// ---------- Gemini ছাড়া নিজের উত্তর (database-এর তথ্য দিয়েই) ----------

function describeProduct(product: Product, lang: Lang): string {
  const stock = (product.stockQuantity ?? 0) > 0;
  const days = product.returnDays ?? POLICIES.defaultReturnDays;
  if (lang === "bn") {
    return `• ${product.title} — ${formatTaka(product.price, lang)} (আগে ${formatTaka(product.originalPrice, lang)}), রেটিং ${n(product.rating, lang)}/৫, ${product.store}${product.freeDelivery ? ", ফ্রি ডেলিভারি" : ""}, ${n(days, lang)} দিনে রিটার্ন, ${stock ? "স্টকে আছে" : "এখন স্টকে নেই"}`;
  }
  return `• ${product.title} — ${formatTaka(product.price, lang)} (was ${formatTaka(product.originalPrice, lang)}), rated ${product.rating}/5, sold by ${product.store}${product.freeDelivery ? ", free delivery" : ""}, ${days}-day return, ${stock ? "in stock" : "out of stock"}`;
}

function orderText(order: OrderInfo, lang: Lang): string {
  const status = ORDER_STATUS_TEXT[order.status]?.[lang] ?? order.status;
  const items = order.items.map((i) => `${i.productTitle} ×${n(i.quantity, lang)}`).join(", ");
  const tracking = order.trackingNumber ? (lang === "bn" ? ` ট্র্যাকিং নম্বর: ${order.trackingNumber}${order.shippingCarrier ? ` (${order.shippingCarrier})` : ""}।` : ` Tracking: ${order.trackingNumber}${order.shippingCarrier ? ` (${order.shippingCarrier})` : ""}.`) : "";
  return lang === "bn"
    ? `আপনার অর্ডার ${order.orderNumber}-এর অবস্থা: ${status}। পণ্য: ${items}। মোট ${formatTaka(order.total, lang)} (ডেলিভারি চার্জ ${formatTaka(order.shippingFee, lang)})।${tracking}`
    : `Your order ${order.orderNumber} is: ${status}. Items: ${items}. Total ${formatTaka(order.total, lang)} (shipping ${formatTaka(order.shippingFee, lang)}).${tracking}`;
}

function ruleBasedReply(facts: Facts): string {
  const { lang, intents } = facts;
  const bn = lang === "bn";
  const blocks: string[] = [];
  const push = (en: string, bnText: string) => blocks.push(bn ? bnText : en);

  if (!facts.backendUp) {
    push("Store data is not connected right now, so I can only share general help.", "দোকানের ডাটাবেস এই মুহূর্তে যুক্ত নেই, তাই আমি শুধু সাধারণ সাহায্য দিতে পারব।");
  }

  if (intents.includes("greeting") && intents.length === 1) {
    return bn
      ? "হ্যালো! আমি Vira, VendorVerse-এর সহকারী। অর্ডার, পেমেন্ট, রিটার্ন, ডেলিভারি বা পণ্য বেছে নিতে সাহায্য করতে পারি। কী জানতে চান?"
      : "Hello! I'm Vira, VendorVerse's assistant. I can help with orders, payments, returns, delivery, or picking a product. What would you like to know?";
  }
  if (intents.includes("thanks") && intents.length === 1) {
    return bn ? "আপনাকেও ধন্যবাদ! আর কিছু লাগলে বলবেন।" : "You're welcome! Let me know if you need anything else.";
  }

  if (intents.includes("order")) {
    if (facts.order) blocks.push(orderText(facts.order, lang));
    else if (facts.orderLookupTried) push("I couldn't find a guest order with that order number and email. Please double-check both. If you ordered while logged in, open My Orders after logging in.", "ওই অর্ডার নম্বর ও ইমেইল দিয়ে কোনো অর্ডার পাইনি। দয়া করে দুটোই আবার দেখুন। লগইন করে অর্ডার করলে লগইন করে My Orders-এ দেখুন।");
    else push("To check an order, please send your order number (it starts with VV-) and the email you used at checkout. Never share passwords or OTPs. I can't cancel orders myself — cancellation is possible only before shipping, through the store team.", "অর্ডার দেখতে আপনার অর্ডার নম্বর (VV- দিয়ে শুরু) আর চেকআউটে দেওয়া ইমেইল পাঠান। পাসওয়ার্ড বা OTP দেবেন না। আমি নিজে অর্ডার বাতিল করতে পারি না — শিপ হওয়ার আগে স্টোর টিমের মাধ্যমে বাতিল সম্ভব।");
  }

  if (intents.includes("payment")) {
    push(
      `Right now you can pay with Cash on Delivery at checkout${POLICIES.onlinePaymentEnabled ? " and by online payment" : "; online payment is not enabled yet"}. Never share card numbers, PINs or OTPs in chat.`,
      `এখন চেকআউটে ক্যাশ অন ডেলিভারিতে পেমেন্ট করা যায়${POLICIES.onlinePaymentEnabled ? " এবং অনলাইন পেমেন্টও চালু আছে" : "; অনলাইন পেমেন্ট এখনো চালু হয়নি"}। চ্যাটে কার্ড নম্বর, PIN বা OTP দেবেন না।`,
    );
  }

  if (intents.includes("shipping")) {
    push(
      `Delivery charge is ${formatTaka(POLICIES.shippingFeePerStore, "en")} per seller store in your order; products marked Free Delivery add no charge. I can't promise an exact delivery date — track your order for updates.`,
      `ডেলিভারি চার্জ আপনার অর্ডারের প্রতিটি বিক্রেতার দোকানের জন্য ${formatTaka(POLICIES.shippingFeePerStore, "bn")}; "ফ্রি ডেলিভারি" লেখা পণ্যে কোনো চার্জ নেই। নির্দিষ্ট তারিখের নিশ্চয়তা দিতে পারি না — অর্ডার ট্র্যাক করে আপডেট দেখুন।`,
    );
  }

  if (intents.includes("return") || intents.includes("warranty")) {
    const product = facts.mentioned ?? (facts.matches.length === 1 ? facts.matches[0] : null);
    if (product) {
      const days = product.returnDays ?? POLICIES.defaultReturnDays;
      push(
        `"${product.title}": ${days}-day return, warranty: ${product.warranty ?? "not specified by the seller"}.`,
        `"${product.title}": ${n(days, lang)} দিনের মধ্যে রিটার্ন করা যায়, ওয়ারেন্টি: ${product.warranty ?? "বিক্রেতা উল্লেখ করেননি"}।`,
      );
    } else {
      push(
        `Each product page shows its own return window (usually ${POLICIES.defaultReturnDays} days) and warranty. Keep the product, packaging and order number ready. ${POLICIES.refundTimelineEn ?? "The exact refund time isn't fixed in my system — the support team will confirm it."}`,
        `প্রতিটি পণ্যের পাতায় নিজস্ব রিটার্ন সময় (সাধারণত ${n(POLICIES.defaultReturnDays, lang)} দিন) ও ওয়ারেন্টি লেখা থাকে। পণ্য, প্যাকেজিং ও অর্ডার নম্বর হাতের কাছে রাখুন। ${POLICIES.refundTimelineBn ?? "রিফান্ড কত দিনে আসবে তা আমার সিস্টেমে নির্দিষ্ট নেই — সাপোর্ট টিম নিশ্চিত করবে।"}`,
      );
    }
  }

  if (intents.includes("voucher")) {
    if (facts.vouchers.length > 0) {
      const lines = facts.vouchers.slice(0, 4).map((v) => `• ${v.code} — ${v.title}${v.condition ? ` (${v.condition})` : ""}`).join("\n");
      push(`Live vouchers right now (collect on the Vouchers page, enter the code at checkout):\n${lines}`, `এখন চালু ভাউচার (Vouchers পেজ থেকে collect করুন, চেকআউটে কোড দিন):\n${lines}`);
    } else push("There are no live vouchers right now. Check the Vouchers page later.", "এই মুহূর্তে কোনো ভাউচার চালু নেই। পরে Vouchers পেজ দেখুন।");
  }

  if (intents.includes("coins")) {
    push("VV Coins: check in once a day — 10 coins daily, and 50 coins on the 7th day of a streak.", "VV Coins: প্রতিদিন একবার চেক-ইন করুন — রোজ ১০ কয়েন, টানা ৭ম দিনে ৫০ কয়েন।");
  }

  if (intents.includes("campaign") && facts.campaigns.length > 0) {
    const lines = facts.campaigns.slice(0, 3).map((c) => `• ${c.name} — ${c.description}`).join("\n");
    push(`Current and upcoming campaigns:\n${lines}`, `চলমান ও আসন্ন ক্যাম্পেইন:\n${lines}`);
  }

  const asksProducts = intents.includes("product") || (intents.includes("other") && facts.matches.length > 0);
  if (asksProducts) {
    if (facts.matches.length > 0) {
      const list = facts.matches.map((p) => describeProduct(p, lang)).join("\n");
      push(
        `Here ${facts.matches.length > 1 ? "are some options" : "is what I found"}${facts.budget ? ` within ${formatTaka(facts.budget, "en")}` : ""}:\n${list}`,
        `${facts.budget ? `${formatTaka(facts.budget, "bn")}-এর মধ্যে ` : ""}এগুলো পেয়েছি:\n${list}`,
      );
    } else if (facts.backendUp) {
      push(
        `I couldn't find a matching product${facts.budget ? ` within ${formatTaka(facts.budget, "en")}` : ""}. Try another name, a higher budget, or browse the categories.`,
        `${facts.budget ? `${formatTaka(facts.budget, "bn")}-এর মধ্যে ` : ""}মিলছে এমন পণ্য পাইনি। অন্য নাম বা বেশি বাজেট দিয়ে চেষ্টা করুন, অথবা ক্যাটাগরি দেখুন।`,
      );
    }
  }

  if (blocks.length === 0 || (blocks.length === 1 && !facts.backendUp)) {
    push(
      "I can help with orders, delivery, returns, payments, vouchers and finding products. Tell me a bit more — for example the product you want or your budget. (বাংলায়ও লিখতে পারেন।)",
      "আমি অর্ডার, ডেলিভারি, রিটার্ন, পেমেন্ট, ভাউচার ও পণ্য খুঁজতে সাহায্য করতে পারি। একটু বিস্তারিত বলুন — যেমন কোন পণ্য বা কত বাজেট। (English-ও লিখতে পারেন।)",
    );
  }
  return blocks.join("\n\n");
}

// ---------- মূল function ----------

export async function generateViraReply(history: ChatTurn[], message: string, previousLang: Lang = "en"): Promise<BotReply> {
  const lang = detectLanguage(message, previousLang);
  const facts = await gatherFacts(message, history, lang);
  const context = buildContext(facts);

  const aiText = await askGemini(history, message, context, lang);
  const text = aiText ?? ruleBasedReply(facts);

  const suggestions = facts.matches.slice(0, 3).map(toSuggestion);
  return { text, language: lang, suggestions, usedAI: Boolean(aiText) };
}
