// Vira chatbot — message-এ কী জানতে চাইছে (intent) বোঝা। বাংলা, English আর Banglish তিনটাই ধরে।

export type Intent =
  | "order"
  | "return"
  | "payment"
  | "shipping"
  | "voucher"
  | "coins"
  | "warranty"
  | "campaign"
  | "product"
  | "greeting"
  | "thanks"
  | "other";

const RULES: [Intent, RegExp][] = [
  ["order", /\b(order|track|tracking|parcel|where is my|status|cancel)\b|অর্ডার|ট্র্যাক|পার্সেল|কোথায় আছে|বাতিল|ordar|ordr|cancel/i],
  ["return", /\b(return|refund|exchange|money back|replace|ferot|ferat)\b|রিটার্ন|ফেরত|রিফান্ড|বদল|এক্সচেঞ্জ|ফেরৎ/i],
  ["payment", /\b(payment|pay|paying|cod|cash on delivery|bkash|nagad|rocket|card|online pay|taka dite)\b|পেমেন্ট|ক্যাশ অন|বিকাশ|নগদ|কার্ড|টাকা দিতে|টাকা দেব/i],
  ["shipping", /\b(delivery|shipping|ship|deliver|charge|courier|how long|kobe pabo|kotodin)\b|ডেলিভারি|শিপিং|কুরিয়ার|কবে পাব|কতদিন|ডেলিভারী|ডেলিভারি চার্জ/i],
  ["voucher", /\b(voucher|coupon|promo|discount code|code)\b|ভাউচার|কুপন|ডিসকাউন্ট কোড|প্রোমো/i],
  ["coins", /\b(coin|coins|check-?in|reward|points?)\b|কয়েন|চেক ইন|চেক-ইন|রিওয়ার্ড/i],
  ["warranty", /\b(warranty|guarantee|garanti|waranty)\b|ওয়ারেন্টি|গ্যারান্টি|ওয়ারেন্টী/i],
  ["campaign", /\b(sale|flash sale|campaign|offer|offers|deal|deals|12\.12|mega)\b|অফার|সেল|ক্যাম্পেইন|ডিল|ছাড়/i],
  ["product", /\b(product|price|stock|available|buy|suggest|recommend|best|cheap|cheapest|under|below|show me|looking for|need|want|gift|compare|review|rating|dam|koto|lagbe|chai|kinbo)\b|পণ্য|প্রোডাক্ট|দাম|স্টক|কিনব|কিনতে|লাগবে|চাই|সাজেস্ট|সেরা|ভালো|রিভিউ|কত টাকা|কত/i],
  ["greeting", /^\s*(hi|hello|hey|hola|assalamu|salam|assalamualaikum|hlw|helo)\b|হ্যালো|হাই|আসসালামু|সালাম|নমস্কার|হেই/i],
  ["thanks", /\b(thanks|thank you|thx|dhonnobad|dhonyobad)\b|ধন্যবাদ|শুকরিয়া/i],
];

// একাধিক intent একসাথে থাকতে পারে ("return policy আর payment") — সব ফেরত দেয়
export function detectIntents(text: string): Intent[] {
  const found: Intent[] = [];
  for (const [intent, pattern] of RULES) {
    if (pattern.test(text) && !found.includes(intent)) found.push(intent);
  }
  // product আর অন্য policy দুইটা একসাথে এলে ("this phone return kora jabe") product-ও থাকে, ঠিক আছে
  return found.length > 0 ? found : ["other"];
}

const ORDER_NUMBER = /\bVV-[A-Z0-9]{8,}\b/i;
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

export function extractOrderLookup(text: string): { orderNumber: string | null; email: string | null } {
  return {
    orderNumber: text.match(ORDER_NUMBER)?.[0]?.toUpperCase() ?? null,
    email: text.match(EMAIL)?.[0]?.toLowerCase() ?? null,
  };
}
