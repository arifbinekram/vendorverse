// Gemini না পেলে (key নেই, internet নেই, quota শেষ) — admin-এর লেখা থেকে সহজ নিয়মে
// কত % ছাড়, কয় দিন, কোন ধরনের product আর কোন রং, তা বের করা। AI নয়, তাই উত্তরে "offline" লেখা থাকে।
import { LIMITS, type Theme } from "./agent-tools";

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

// বাংলা শব্দ → দোকানের product-এর ইংরেজি নাম (product-এর নাম ইংরেজিতে)
const BN_WORDS: [string, string][] = [
  ["পাওয়ার ব্যাংক", "power bank"],
  ["স্মার্ট ওয়াচ", "smart watch"],
  ["ইয়ারবাড", "earbuds"],
  ["হেডফোন", "headphone"],
  ["মোবাইল", "phone"],
  ["ফোন", "phone"],
  ["ল্যাপটপ", "laptop"],
  ["ঘড়ি", "watch"],
  ["জুতা", "sneakers"],
  ["জুতো", "sneakers"],
  ["শাড়ি", "saree"],
  ["চাল", "rice"],
  ["মধু", "honey"],
  ["খেলনা", "toy"],
  ["টিভি", "tv"],
  ["ব্যাগ", "bag"],
  ["ক্যামেরা", "camera"],
  ["কিবোর্ড", "keyboard"],
];

// একসাথে থাকা দুই শব্দের নাম — আলাদা করে খুঁজলে ভুল product আসে ("smart" মানে TV-ও)
const PHRASES = ["power bank", "smart watch", "smart tv", "gaming keyboard", "gaming controller", "cricket bat", "fry pan"];

// এগুলো product-এর নাম নয় — খোঁজার শব্দ থেকে বাদ
const STOP_WORDS = new Set(
  ("make create build new the sale sales campaign for and with off percent discount discounts next week weeks this from today tomorrow " +
    "all products product items some top best please flat only day days give want run start offer offers deal deals " +
    "winter summer festival eid puja gadget gadgets tech fashion grocery groceries flash weekend month")
    .split(" "),
);

// theme অনুযায়ী কোন category-র জনপ্রিয় product (খোঁজায় কিছু না পেলে)
export const THEME_CATEGORY: Partial<Record<Theme, string>> = {
  tech: "electronic-accessories",
  fashion: "mens-boys-fashion",
  grocery: "groceries",
};

export type OfflineRequest = {
  percentOff: number; // কত % ছাড়
  durationDays: number; // কয় দিন
  keywords: string[]; // কোন product খুঁজব
  theme: Theme; // banner-এর রং
  startsToday: boolean; // আজ থেকে, নাকি কাল থেকে
  flash: boolean; // "flash sale" বলেছে কিনা
};

// admin-এর লেখা পড়া: "৫ দিনের gadget sale, earbuds আর power bank-এ ২০% ছাড়"
export function readRequest(prompt: string): OfflineRequest {
  let text = prompt.replace(/[০-৯]/g, (digit) => String(BN_DIGITS.indexOf(digit))).toLowerCase(); // বাংলা সংখ্যা → ইংরেজি
  for (const [bn, en] of BN_WORDS) text = text.split(bn).join(` ${en} `);

  const percent = /(\d{1,2})\s*(%|percent|শতাংশ)/.exec(text); // "20%" বা "২০%"
  const days = /(\d{1,2})\s*-?\s*(days?|din|দিন)/.exec(text); // "5 days" বা "৫ দিনের"

  const theme: Theme = /winter|শীত/.test(text)
    ? "winter"
    : /eid|ঈদ|puja|পূজা|festival|উৎসব/.test(text)
      ? "festival"
      : /summer|গরম/.test(text)
        ? "summer"
        : /gadget|tech|phone|laptop|earbuds|watch|camera|keyboard|power bank/.test(text)
          ? "tech"
          : /fashion|saree|dress|shirt|sneakers|bag|sandal/.test(text)
            ? "fashion"
            : /rice|honey|grocery|groceries|mango|apple|food/.test(text)
              ? "grocery"
              : "default";

  const keywords: string[] = [];
  for (const phrase of PHRASES) {
    if (text.includes(phrase)) {
      keywords.push(phrase); // দুই শব্দের নাম একসাথে
      text = text.split(phrase).join(" ");
    }
  }
  for (const word of text.split(/[^a-z]+/)) {
    if (word.length >= 3 && !STOP_WORDS.has(word) && !keywords.includes(word)) keywords.push(word);
  }

  return {
    percentOff: clamp(percent ? Number(percent[1]) : 15, LIMITS.minPercent, LIMITS.maxPercent),
    durationDays: clamp(days ? Number(days[1]) : 7, LIMITS.minDays, LIMITS.maxDays),
    keywords: keywords.slice(0, 5),
    theme,
    startsToday: /today|আজ/.test(text),
    flash: /flash|ফ্ল্যাশ/.test(text),
  };
}

// সংখ্যাকে সীমার ভেতরে রাখা
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

// campaign-এর নাম: theme বা প্রথম product-এর নাম থেকে
export function offlineName(request: OfflineRequest): string {
  const names: Partial<Record<Theme, string>> = { winter: "Winter Sale", festival: "Festival Sale", summer: "Summer Sale", tech: "Gadget Fest", fashion: "Fashion Week", grocery: "Fresh Grocery Week" };
  if (names[request.theme]) return names[request.theme]!;
  const first = request.keywords[0];
  return first ? `${first.replace(/\b\w/g, (c) => c.toUpperCase())} Week` : "Special Sale";
}
