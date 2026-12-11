// Search / category page-এর URL-এর filter পড়া আর নতুন link বানানো।
// backend ভুল মান পেলে 400 দেয়, তাই URL-এ কেউ আজেবাজে কিছু লিখলে এখানেই বাদ দিই।

import type { BrowseParams, BrowseSort } from "@/types";

export const SORT_OPTIONS: { value: BrowseSort; label: string }[] = [
  { value: "best-match", label: "Best Match" }, // শুধু search-এ
  { value: "best-selling", label: "Best Selling" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "top-rated", label: "Top Rated" },
];

type RawSearchParams = Record<string, string | string[] | undefined>;

// ?a=1&a=2 হলে প্রথমটা নেওয়া
function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

// "1,500" বা "-5" নয় — শুধু 0 বা তার বেশি পূর্ণ সংখ্যা
function wholeNumber(value: string | undefined): number | undefined {
  if (!value || !/^\d{1,8}$/.test(value.trim())) return undefined;
  return Number(value.trim());
}

// URL-এর searchParams → backend-এ পাঠানোর মতো পরিষ্কার filter
export function parseBrowseParams(raw: RawSearchParams): BrowseParams {
  const q = first(raw.q)?.trim().slice(0, 100); // সর্বোচ্চ ১০০ অক্ষর
  const category = first(raw.category)?.trim();
  const sort = first(raw.sort);
  return {
    q: q || undefined,
    category: category && /^[\p{L}\p{N}\p{M}-]{1,100}$/u.test(category) ? category : undefined, // শুধু slug-এর মতো লেখা
    sort: SORT_OPTIONS.some((option) => option.value === sort) ? (sort as BrowseSort) : undefined,
    minPrice: wholeNumber(first(raw.minPrice)),
    maxPrice: wholeNumber(first(raw.maxPrice)),
    mall: first(raw.mall) === "1" ? "1" : undefined,
    freeDelivery: first(raw.freeDelivery) === "1" ? "1" : undefined,
  };
}

// এখনকার filter-এর সাথে কিছু বদলে নতুন link: buildHref("/search", params, { sort: "newest" })
export function buildHref(basePath: string, params: BrowseParams, changes: Partial<BrowseParams> = {}): string {
  const merged = { ...params, ...changes };
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(merged)) {
    if (key === "limit") continue; // limit URL-এ রাখি না
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `${basePath}?${text}` : basePath;
}
