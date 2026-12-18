// AI agent-এর নির্দেশনা আর তার "tool"-গুলো — Gemini নিজে ঠিক করে কোন tool কখন ডাকবে (function calling)।
// Tool-গুলো আসলে আমাদের backend-এর function: product খোঁজা, category দেখা, শেষে campaign-এর draft save।

// যেকোনো campaign-এর সীমা (AI যা-ই বলুক, backend এগুলো মানায়)
export const LIMITS = {
  minPercent: 5, // সবচেয়ে কম ছাড় %
  maxPercent: 70, // সবচেয়ে বেশি ছাড় %
  minDays: 1,
  maxDays: 30,
  maxProducts: 12, // একটা draft-এ সর্বোচ্চ product
  maxTurns: 6, // agent সর্বোচ্চ কয়বার Gemini-কে ডাকবে
};

export const THEMES = ["winter", "summer", "festival", "tech", "fashion", "grocery", "default"] as const;
export type Theme = (typeof THEMES)[number];
export const CAMPAIGN_TYPES = ["MEGA_SALE", "FLASH_SALE", "THEME_WEEK"] as const;

// Agent-কে বলা: সে কে, কী করবে, কোন নিয়ম মানবে
export function systemPrompt(today: string): string {
  return `You are the marketing campaign planner of VendorVerse, a Bangladeshi multi-vendor online marketplace (prices in Taka).
The admin describes a campaign in English, Bangla or Banglish. Build ONE campaign draft from it.

How to work:
1. Find products with search_products. Search in English words (for example, translate "ঘড়ি" to "watch"). Try several short searches if the request names several kinds of products. Use list_categories when you need category slugs.
2. Pick 3 to ${LIMITS.maxProducts} products that match the request. Use only product ids that came from search_products.
3. Finish by calling create_campaign_draft exactly once.

Rules:
- Today is ${today} (Asia/Dhaka). startDate is YYYY-MM-DD and not before today; if the admin gives no date, start tomorrow.
- percentOff is between ${LIMITS.minPercent} and ${LIMITS.maxPercent}. Use the admin's number when given. You may give different products different discounts.
- durationDays is between ${LIMITS.minDays} and ${LIMITS.maxDays} (default 7). Use FLASH_SALE for 1–2 day deals, MEGA_SALE for big store-wide sales, otherwise THEME_WEEK.
- Write name, title, subtitle, description and tag in English. title: max 20 characters, a short banner headline such as "GADGET FEST". subtitle: max 30 characters, such as "Up to 20% off". description: max 160 characters. tag: max 60 characters, such as "5 days only".`;
}

// Gemini-কে দেওয়া tool-এর বর্ণনা (নাম, কাজ, কী কী input লাগে) — Gemini API-র functionDeclarations
export const TOOL_DECLARATIONS = [
  {
    name: "list_categories",
    description: "List all product categories of the store with their sub-categories and how many products each has.",
  },
  {
    name: "search_products",
    description:
      "Search the store's products with English words, optionally inside one category. Returns up to 15 products with id, title, regular price in Taka, category, stock, units sold and rating.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search words in English, e.g. 'earbuds' or 'smart watch'. Leave empty to list a category's best sellers." },
        category: { type: "string", description: "Optional category slug from list_categories, e.g. 'electronic-accessories'." },
        maxPrice: { type: "integer", description: "Optional highest regular price in Taka." },
      },
    },
  },
  {
    name: "create_campaign_draft",
    description: "Save the final campaign draft. It is saved switched off so the admin can review it. Call this once, at the end.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string", description: "Campaign name, 3 to 80 characters, e.g. 'Gadget Fest'." },
        type: { type: "string", enum: [...CAMPAIGN_TYPES], description: "MEGA_SALE, FLASH_SALE or THEME_WEEK." },
        title: { type: "string", description: "Banner headline, max 20 characters." },
        subtitle: { type: "string", description: "Banner second line, max 30 characters." },
        description: { type: "string", description: "One or two sentences, max 160 characters." },
        tag: { type: "string", description: "Short label above the banner, max 60 characters." },
        theme: { type: "string", enum: [...THEMES], description: "Banner colours." },
        startDate: { type: "string", description: "First day, YYYY-MM-DD." },
        durationDays: { type: "integer", description: `Number of days, ${LIMITS.minDays} to ${LIMITS.maxDays}.` },
        products: {
          type: "array",
          description: "Products in the campaign with their discount.",
          items: {
            type: "object",
            properties: {
              productId: { type: "string", description: "Product id from search_products." },
              percentOff: { type: "integer", description: `Discount percent, ${LIMITS.minPercent} to ${LIMITS.maxPercent}.` },
            },
            required: ["productId", "percentOff"],
          },
        },
      },
      required: ["name", "type", "title", "subtitle", "description", "startDate", "durationDays", "products"],
    },
  },
];

// banner-এর রং — theme অনুযায়ী (homepage-এর অন্য campaign-এর মতো একই ধাঁচের gradient)
export const BACKGROUNDS: Record<Theme, string> = {
  winter: "radial-gradient(circle at 78% 40%, #93c5fd 0%, rgba(147,197,253,0) 42%), linear-gradient(115deg, #0b1b3f 0%, #1d4ed8 55%, #38bdf8 100%)",
  summer: "radial-gradient(circle at 80% 45%, #fde047 0%, rgba(253,224,71,0) 40%), linear-gradient(115deg, #7c2d12 0%, #ea580c 55%, #f59e0b 100%)",
  festival: "radial-gradient(circle at 80% 45%, #fcd34d 0%, rgba(252,211,77,0) 40%), linear-gradient(115deg, #064e3b 0%, #047857 55%, #b45309 100%)",
  tech: "radial-gradient(circle at 78% 40%, #38bdf8 0%, rgba(56,189,248,0) 42%), linear-gradient(115deg, #0b1b3f 0%, #1e3a8a 55%, #6d28d9 100%)",
  fashion: "radial-gradient(circle at 80% 45%, #f9a8d4 0%, rgba(249,168,212,0) 40%), linear-gradient(115deg, #500724 0%, #be185d 55%, #7c3aed 100%)",
  grocery: "radial-gradient(circle at 80% 45%, #bef264 0%, rgba(190,242,100,0) 40%), linear-gradient(115deg, #14532d 0%, #15803d 55%, #65a30d 100%)",
  default: "radial-gradient(circle at 80% 45%, #ff8a3d 0%, rgba(255,138,61,0) 40%), linear-gradient(115deg, #2a0b63 0%, #5b21b6 52%, #b4237a 100%)",
};
