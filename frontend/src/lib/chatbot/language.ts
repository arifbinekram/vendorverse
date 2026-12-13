// Vira chatbot — ভাষা চেনা (Bangla / English / Banglish)
// Banglish = বাংলা কথা ইংরেজি অক্ষরে ("return policy ki", "dam koto"). এরকম লেখা এলে বাংলা script-এ উত্তর দেয়।

export type Lang = "bn" | "en";

const BANGLA_CHARS = /[\u0980-\u09FF]/g;
const LATIN_CHARS = /[A-Za-z]/g;

// Banglish-এ বহুল ব্যবহৃত শব্দ (শুধু ইংরেজিতে প্রায় আসে না এমন শব্দ)
const BANGLISH_WORDS = new Set([
  "ki", "kii", "koto", "kemon", "kemne", "kivabe", "kibhabe", "kothay", "kobe", "keno", "kon", "kono",
  "ache", "achhe", "nai", "nei", "lagbe", "chai", "chai", "dao", "den", "dibo", "korbo", "korte", "kore",
  "amar", "amr", "ami", "tomar", "apnar", "apni", "ekta", "ekti", "gulo",
  "takar", "dam", "daam", "niche", "moddhe", "bhalo", "valo", "bhalo", "shundor", "sundor",
  "pabo", "pete", "hobe", "hoy", "hoye", "jabe", "pathabo", "ferot", "ferat", "bolo", "bolun",
  "dekhao", "dekhan", "kinbo", "kinte", "ase", "esheche", "ashbe", "porbe",
]);

export function banglaRatio(text: string): number {
  const bn = (text.match(BANGLA_CHARS) ?? []).length;
  const en = (text.match(LATIN_CHARS) ?? []).length;
  return bn + en === 0 ? 0 : bn / (bn + en);
}

export function isBanglish(text: string): boolean {
  if (banglaRatio(text) > 0) return false;
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  if (words.length === 0) return false;
  const hits = words.filter((word) => BANGLISH_WORDS.has(word)).length;
  // অন্তত ২টা Banglish শব্দ এবং মোট শব্দের ৩০%+ — নইলে "suggest a phone under 5000 taka"-এর মতো English বাক্যও Banglish ধরা পড়ত
  return (hits >= 2 && hits / words.length >= 0.3) || (words.length <= 3 && hits >= 1);
}

// কোন ভাষায় উত্তর দেব: বাংলা অক্ষর বেশি বা Banglish হলে "bn", নইলে "en".
// কিছুই বোঝা না গেলে (যেমন শুধু "12345") আগের ভাষা (fallback) ধরা হয়।
export function detectLanguage(text: string, fallback: Lang = "en"): Lang {
  const ratio = banglaRatio(text);
  if (ratio >= 0.3) return "bn";
  if (isBanglish(text)) return "bn";
  if ((text.match(LATIN_CHARS) ?? []).length >= 3) return "en";
  return fallback;
}

// বাংলা সংখ্যা → ইংরেজি সংখ্যা ("৫০০০" → "5000")
export function normalizeDigits(text: string): string {
  return text.replace(/[\u09E6-\u09EF]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6));
}

// English সংখ্যা → বাংলা সংখ্যা (শুধু বাংলা উত্তরে দেখানোর জন্য)
export function toBanglaDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => String.fromCharCode(0x09e6 + Number(digit)));
}

export function formatTaka(amount: number, lang: Lang): string {
  const text = amount.toLocaleString("en-IN");
  return `৳${lang === "bn" ? toBanglaDigits(text) : text}`;
}
