import { NextRequest, NextResponse } from "next/server";

const API_URL = process.env.API_URL?.replace(/\/$/, "");
const SESSION_COOKIE = "vv_session";
const SESSION_MAX_AGE = 30 * 24 * 60 * 60;

type RouteContext = { params: Promise<{ path: string[] }> };

function unavailable() {
  return NextResponse.json({ message: "Marketplace API is not configured." }, { status: 503 });
}

async function proxy(request: NextRequest, context: RouteContext) {
  if (!API_URL) return unavailable();
  const { path } = await context.params;
  const target = new URL(`${API_URL}/api/${path.map(encodeURIComponent).join("/")}`);
  target.search = request.nextUrl.search;

  const headers = new Headers({ Accept: "application/json" });
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const adminToken = request.headers.get("x-admin-token");
  if (adminToken) headers.set("x-admin-token", adminToken);
  const riderToken = request.headers.get("x-rider-token");
  if (riderToken) headers.set("x-rider-token", riderToken);

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const response = await fetch(target, {
    method: request.method,
    headers,
    ...(hasBody ? { body: await request.text() } : {}),
    cache: "no-store",
  });
  const body = await response.json();

  if (path[0] === "auth" && (path[1] === "register" || path[1] === "login") && response.ok) {
    const { token: sessionToken, ...safeBody } = body as { token: string; [key: string]: unknown };
    const result = NextResponse.json(safeBody, { status: response.status });
    result.cookies.set(SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });
    return result;
  }

  const result = NextResponse.json(body, { status: response.status });
  if (path[0] === "auth" && path[1] === "logout" && response.ok) {
    result.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  }
  return result;
}

export async function GET(request: NextRequest, context: RouteContext) {
  return proxy(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return proxy(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return proxy(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return proxy(request, context);
}
