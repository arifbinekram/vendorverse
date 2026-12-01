// Login এখনো নেই, তাই প্রতিটা browser নিজের জন্য একটা random id রাখে (localStorage-এ)।
// কে কোন voucher collect করেছে, কে কবে check-in করেছে — backend এই id দিয়ে চেনে।
// (শুধু browser-এ ডাকতে হবে — useEffect বা click-এর ভেতরে)

const KEY = "vv-visitor-id";

export function getVisitorId(): string {
  try {
    const saved = localStorage.getItem(KEY); // আগে বানানো থাকলে সেটাই
    if (saved) return saved;
    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID() // যেমন "3f1c9a52-..."
        : `visitor-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`; // পুরনো browser-এর জন্য
    localStorage.setItem(KEY, id);
    return id;
  } catch {
    return "guest-visitor"; // private mode-এ localStorage না চললে
  }
}
