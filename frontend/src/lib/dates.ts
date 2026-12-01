// ISO সময় → মানুষের পড়ার মতো: "2 Dec 2026, 11:59 pm" (laptop-এর নিজের সময় অনুযায়ী)
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}
