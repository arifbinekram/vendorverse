// Vira chatbot — product খোঁজা ও suggest করা (database-এর product-এর উপর)

import type { Product } from "@/types";
import { normalizeDigits } from "./language";

// বাংলা/Banglish শব্দ → ইংরেজি product শব্দ (আপনার product বাড়লে এখানে শব্দ যোগ করুন)
const SYNONYMS: Record<string, string[]> = {
  phone: ["smartphone", "phone", "mobile"], ফোন: ["smartphone", "phone"], মোবাইল: ["smartphone", "phone"], mobile: ["smartphone", "phone"],
  earbuds: ["earbuds", "headphone"], হেডফোন: ["earbuds", "headphone"], headphone: ["earbuds", "headphone"], ইয়ারবাড: ["earbuds"], ইয়ারফোন: ["earbuds"],
  watch: ["watch"], ঘড়ি: ["watch"], ghori: ["watch"], smartwatch: ["watch"],
  laptop: ["laptop"], ল্যাপটপ: ["laptop"], computer: ["laptop", "monitor", "keyboard"], কম্পিউটার: ["laptop", "monitor"],
  shoe: ["shoe", "sneaker", "boot", "sandal"], shoes: ["shoe", "sneaker", "boot", "sandal"], জুতা: ["shoe", "sneaker", "boot", "sandal"], juta: ["shoe", "sneaker", "boot", "sandal"], স্যান্ডেল: ["sandal"],
  saree: ["saree"], শাড়ি: ["saree"], sari: ["saree"], shari: ["saree"],
  dress: ["dress"], জামা: ["dress", "shirt"], পোশাক: ["dress", "shirt", "jeans"], tshirt: ["t-shirt", "polo"], শার্ট: ["t-shirt", "polo"], পাঞ্জাবি: ["panjabi"],
  jeans: ["jeans", "denim"], জিন্স: ["jeans", "denim"],
  bag: ["bag", "handbag", "backpack"], ব্যাগ: ["bag", "handbag", "backpack"], handbag: ["handbag"],
  tv: ["tv"], টিভি: ["tv"], television: ["tv"],
  rice: ["rice"], চাল: ["rice"], চাউল: ["rice"], honey: ["honey"], মধু: ["honey"], madhu: ["honey"],
  skincare: ["skin", "serum", "lotion"], সিরাম: ["serum"], lipstick: ["lipstick"], লিপস্টিক: ["lipstick"], cream: ["skin", "serum"],
  toy: ["toy", "teddy"], খেলনা: ["toy", "teddy"], khelna: ["toy", "teddy"], teddy: ["teddy"],
  baby: ["baby"], শিশু: ["baby"], বাচ্চা: ["baby"], bachcha: ["baby"],
  cricket: ["cricket"], ক্রিকেট: ["cricket"], football: ["football"], ফুটবল: ["football"], bat: ["bat"],
  gaming: ["gaming"], গেম: ["gaming"], game: ["gaming"],
  powerbank: ["power", "bank"], পাওয়ারব্যাংক: ["power", "bank"], charger: ["power", "bank"],
  camera: ["camera"], ক্যামেরা: ["camera"], printer: ["printer"], প্রিন্টার: ["printer"],
  bike: ["bicycle"], cycle: ["bicycle"], সাইকেল: ["bicycle"],
  kitchen: ["pan", "tea", "mug", "kitchen"], রান্না: ["pan", "kitchen"], mug: ["mug"], কাপ: ["mug", "cup"],
  gift: ["ring", "teddy", "handbag", "watch"], উপহার: ["ring", "teddy", "handbag", "watch"],
};

const STOPWORDS = new Set([
  "the", "a", "an", "is", "are", "do", "you", "have", "any", "i", "me", "my", "want", "need", "looking", "for", "to", "buy", "show",
  "best", "good", "cheap", "cheapest", "under", "below", "less", "than", "within", "price", "of", "in", "on", "with", "and", "or",
  "please", "can", "tell", "about", "suggest", "recommend", "something", "product", "products", "what", "which", "how", "much",
  "ki", "ache", "amar", "amr", "ami", "lagbe", "chai", "dao", "koto", "dam", "taka", "takar", "niche", "moddhe", "ekta", "ekti", "bolo",
  "কি", "কী", "আছে", "আমার", "আমি", "লাগবে", "চাই", "দাও", "দিন", "কত", "দাম", "টাকা", "টাকার", "নিচে", "মধ্যে", "একটা", "একটি", "বলো", "বলুন", "ভালো", "সেরা", "কোনটা", "কোন", "এর", "এই", "টা", "গুলো",
  "dekhao", "dekhan", "kinbo", "kinte", "valo", "bhalo", "kon", "konta",
  "return", "refund", "policy", "payment", "pay", "delivery", "shipping", "order", "voucher", "coupon", "warranty", "track", "cancel", "available", "stock", "it", "this", "that", "are", "there", "does", "will", "get",
  "রিটার্ন", "রিফান্ড", "পেমেন্ট", "ডেলিভারি", "অর্ডার", "ভাউচার", "ওয়ারেন্টি", "নিয়ম", "পলিসি", "স্টক", "পাওয়া", "যাবে", "যায়",
]);

export type SearchResult = { products: Product[]; maxPrice: number | null; keywords: string[]; wantsBest: boolean; wantsCheap: boolean };

function words(text: string): string[] {
  return normalizeDigits(text.toLowerCase()).match(/[a-z0-9\u0980-\u09FF'.-]+/g) ?? [];
}

// "5000 টাকার নিচে" / "under 2000" / "below 1,500 taka" → 5000
export function extractBudget(text: string): number | null {
  const t = normalizeDigits(text.toLowerCase()).replace(/(\d),(\d)/g, "$1$2");
  const match = t.match(/(?:under|below|within|less than|upto|up to|max|budget|niche|nichey|নিচে|মধ্যে|moddhe|er moddhe)\D{0,6}(\d{3,7})/) ?? t.match(/(\d{3,7})\s*(?:tk|taka|takar|টাকা|টাকার|৳|BDT)?\s*(?:er |এর )?(?:niche|nichey|নিচে|মধ্যে|moddhe|under|below|কম|এর মধ্যে)/i);
  return match ? Number(match[1]) : null;
}

export function extractKeywords(text: string): string[] {
  const out = new Set<string>();
  for (const word of words(text)) {
    if (STOPWORDS.has(word) || /^\d+$/.test(word) || word.length < 2) continue;
    const mapped = SYNONYMS[word];
    if (mapped) mapped.forEach((item) => out.add(item));
    else out.add(word.replace(/(es|s)$/, "")); // shoes → shoe (সরল plural কাটা)
  }
  return [...out];
}

function haystack(product: Product): string {
  return [product.title, product.brand, product.categoryName, product.category, product.store, product.description, product.vendor]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function popularity(product: Product): number {
  return product.rating * Math.log10(10 + (product.reviews ?? 0)) + Math.log10(10 + (product.sold ?? 0)) * 0.3;
}

export function searchProducts(all: Product[], query: string, limit = 4): SearchResult {
  const lower = query.toLowerCase();
  const maxPrice = extractBudget(query);
  const keywords = extractKeywords(query);
  const wantsBest = /\b(best|top|popular|recommend|suggest|trending)\b|সেরা|ভালো|জনপ্রিয়|valo|bhalo|shera|suggest/.test(lower);
  const wantsCheap = /\b(cheap|cheapest|lowest|affordable|budget)\b|সস্তা|কম দাম|কমদাম|sosta|kom dam/.test(lower);

  let pool = all; // backend শুধু ACTIVE product পাঠায়
  if (maxPrice) pool = pool.filter((p) => p.price <= maxPrice);

  let scored = pool.map((product) => {
    const text = haystack(product);
    const title = product.title.toLowerCase();
    let score = 0;
    for (const keyword of keywords) {
      if (title.includes(keyword)) score += 3;
      else if (text.includes(keyword)) score += 1;
    }
    return { product, score };
  });

  if (keywords.length > 0) {
    const matched = scored.filter((item) => item.score > 0);
    if (matched.length > 0) scored = matched;
    else return { products: [], maxPrice, keywords, wantsBest, wantsCheap }; // শব্দ দিয়েছে কিন্তু কিছু মেলেনি
  }

  scored.sort((a, b) => {
    const stockA = (a.product.stockQuantity ?? 0) > 0 ? 1 : 0; // স্টকে থাকা পণ্য আগে
    const stockB = (b.product.stockQuantity ?? 0) > 0 ? 1 : 0;
    if (stockA !== stockB) return stockB - stockA;
    if (wantsCheap) return a.product.price - b.product.price || b.score - a.score;
    return b.score - a.score || popularity(b.product) - popularity(a.product);
  });

  return { products: scored.slice(0, limit).map((item) => item.product), maxPrice, keywords, wantsBest, wantsCheap };
}

// "tell me about airbeat earbuds" — নির্দিষ্ট product খুঁজে বের করা (policy/warranty প্রশ্নের জন্য)
export function findMentionedProduct(all: Product[], query: string): Product | null {
  const lower = query.toLowerCase();
  let best: { product: Product; score: number } | null = null;
  for (const product of all) {
    const titleWords = product.title.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
    const hits = titleWords.filter((w) => lower.includes(w)).length;
    if (hits >= 2 && (!best || hits > best.score)) best = { product, score: hits };
  }
  return best?.product ?? null;
}
