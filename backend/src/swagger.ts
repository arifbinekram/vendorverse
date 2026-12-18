// Swagger (OpenAPI) — backend-এর সব API এক page-এ: http://localhost:4000/api/docs
// প্রতিটা API-র কাজ, কী পাঠাতে হয়, আর "Try it out" দিয়ে browser থেকেই চালিয়ে দেখা যায়।
import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule, type OpenAPIObject } from "@nestjs/swagger";

// group-এর নাম আর বর্ণনা — Arif-এর অংশগুলো আগে
const TAGS: [name: string, description: string][] = [
  ["browse", "Arif · Homepage: search, category pages and New Arrivals"],
  ["categories", "Arif · Homepage: category menu, tiles and the category tree"],
  ["campaigns", "Arif · Marketing Campaign: banners, Flash Sale and campaign pages"],
  ["vouchers", "Arif · Marketing Campaign: live vouchers and collecting them"],
  ["coins", "Arif · Marketing Campaign: VV Coins daily check-in"],
  ["checkout", "Arif · Marketing Campaign: checkout prices with campaign deals and vouchers"],
  ["admin-campaigns", "Arif · Admin: create, edit and schedule campaigns (needs x-admin-token)"],
  ["admin-vouchers", "Arif · Admin: create and edit vouchers (needs x-admin-token)"],
  ["admin-ai", "Arif · Admin: AI Campaign Assistant — a Gemini agent that drafts campaigns (needs x-admin-token)"],
  ["products", "Product catalog and product details"],
  ["orders", "Orders, order tracking and delivery"],
  ["customers", "Customer account: profile, addresses, wishlist"],
  ["auth", "Customer sign up and log in"],
  ["health", "Server health check"],
];

const METHODS = ["get", "post", "put", "patch", "delete"] as const;

// path থেকে group: /api/browse → "browse", /api/admin/campaigns → "admin-campaigns"
function tagFor(path: string): string {
  const [first, second] = path.replace(/^\/api\//, "").split("/");
  return first === "admin" && second ? `admin-${second}` : first;
}

// কোন API-তে admin token লাগে: path-এ "admin" অংশ থাকলে, আর নতুন product বানানো (POST /api/products)
function needsAdminToken(path: string, method: string): boolean {
  return path.split("/").includes("admin") || (path === "/api/products" && method === "post");
}

// document-এর প্রতিটা API-তে group আর token-এর তালা বসানো (teammate-দের file না ছুঁয়েই)
function decorate(document: OpenAPIObject): OpenAPIObject {
  for (const [path, item] of Object.entries(document.paths)) {
    for (const method of METHODS) {
      const operation = item[method];
      if (!operation) continue;
      if (!operation.tags?.length) operation.tags = [tagFor(path)];
      if (needsAdminToken(path, method)) operation.security = [{ "admin-token": [] }];
    }
  }
  return document;
}

export function setupSwagger(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle("VendorVerse API")
    .setDescription(
      "Backend API of VendorVerse, a multi-vendor marketplace (NestJS + Prisma + PostgreSQL). " +
        "Click an API → Try it out → Execute to call it. Admin APIs need the ADMIN_API_TOKEN from backend/.env: press Authorize and paste it.",
    )
    .setVersion("1.0")
    .addApiKey({ type: "apiKey", name: "x-admin-token", in: "header", description: "ADMIN_API_TOKEN from backend/.env" }, "admin-token")
    .build();
  for (const [name, description] of TAGS) config.tags = [...(config.tags ?? []), { name, description }];

  const document = decorate(SwaggerModule.createDocument(app, config));
  SwaggerModule.setup("api/docs", app, document, {
    customSiteTitle: "VendorVerse API",
    swaggerOptions: { persistAuthorization: true, docExpansion: "none" }, // token একবার দিলেই হয়; শুরুতে সব group বন্ধ
  });
}
