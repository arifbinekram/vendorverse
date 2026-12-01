// Proxy: browser → Next.js (/api/backend/...) → NestJS backend (http://localhost:4000/api/...)
// এতে browser-কে backend-এর ঠিকানা জানতে হয় না, আর CORS-এর ঝামেলাও থাকে না।
import { NextRequest, NextResponse } from "next/server";

const API_URL = process.env.API_URL?.replace(/\/$/, "");

async function forward(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  if (!API_URL) return NextResponse.json({ message: "API_URL is not configured." }, { status: 503 });

  const { path } = await params; // যেমন ["vouchers", "abc123", "collect"]
  const target = `${API_URL}/api/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`;

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const token = request.headers.get("x-admin-token"); // admin page-এর token থাকলে সাথে পাঠাই
  if (token) headers["x-admin-token"] = token;

  try {
    const response = await fetch(target, {
      method: request.method,
      headers,
      body: request.method === "GET" ? undefined : await request.text(), // GET-এ body থাকে না
      cache: "no-store",
    });
    const text = await response.text();
    return new NextResponse(text || null, {
      status: response.status, // backend-এর status হুবহু (400, 401, 404 ...)
      headers: { "Content-Type": response.headers.get("Content-Type") ?? "application/json" },
    });
  } catch {
    return NextResponse.json({ message: "The backend is not running. Start it on port 4000." }, { status: 502 });
  }
}

export { forward as DELETE, forward as GET, forward as POST, forward as PUT };
