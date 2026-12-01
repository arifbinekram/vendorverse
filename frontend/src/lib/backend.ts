// Browser থেকে backend-এ request পাঠানোর helper।
// browser সরাসরি port 4000-এ যায় না — Next.js-এর /api/backend/... proxy দিয়ে যায় (app/api/backend/[...path]/route.ts)।

type CallOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown; // JSON হয়ে যাবে
  token?: string; // admin page-এর token (x-admin-token header)
};

// backend-এর error message বের করা (NestJS কখনো string, কখনো string[] পাঠায়)
function errorMessage(data: unknown, status: number): string {
  const message = (data as { message?: string | string[] } | null)?.message;
  if (Array.isArray(message)) return message.join(" ");
  return message ?? `Request failed (${status})`;
}

export async function callBackend<T>(path: string, options: CallOptions = {}): Promise<T> {
  const response = await fetch(`/api/backend${path}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.token ? { "x-admin-token": options.token } : {}),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: "no-store",
  });

  const text = await response.text(); // খালি উত্তরও হতে পারে
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text }; // JSON না হলে লেখাটাই message
  }
  if (!response.ok) throw new Error(errorMessage(data, response.status));
  return data as T;
}
