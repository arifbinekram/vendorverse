// AI Campaign Assistant (agentic AI) — Marketing Campaign (Arif)
// Admin সাধারণ ভাষায় campaign চায় → Gemini agent আমাদের backend-এর tool ডেকে product খোঁজে →
// শেষে create_campaign_draft ডাকে → backend নিয়ম মিলিয়ে draft save করে (বন্ধ অবস্থায়) → admin দেখে চালু করে।
import { BadRequestException, Injectable } from "@nestjs/common";
import type { CampaignType } from "@prisma/client";

import { BrowseService } from "../browse/browse.service";
import { isVisible, productInclude } from "../campaigns/campaign-view";
import { CategoriesService } from "../categories/categories.service";
import { PrismaService } from "../prisma/prisma.service";
import { BACKGROUNDS, CAMPAIGN_TYPES, LIMITS, systemPrompt, THEMES, TOOL_DECLARATIONS, type Theme } from "./agent-tools";
import { GeminiClient, GeminiError, type GeminiContent, type GeminiPart } from "./gemini.client";
import { clamp, offlineName, readRequest, THEME_CATEGORY } from "./offline-planner";

// agent-এর প্রতিটা ধাপ (admin page-এ দেখানো হয়: AI কোন tool ডেকেছে, কী পেয়েছে)
type AgentStep = { tool: string; input: Record<string, unknown>; output: string };

// save করার আগের পরিকল্পনা — AI বা offline, দুই জায়গা থেকেই এই আকারে আসে
type DraftPlan = {
  name: string;
  type: CampaignType;
  title: string;
  subtitle: string;
  description: string;
  tag: string;
  theme: Theme;
  startDate?: string; // YYYY-MM-DD
  durationDays: number;
  products: { productId: string; percentOff: number }[];
};

// লেখাকে সীমার ভেতরে রাখা (না থাকলে বিকল্প)
function text(value: unknown, max: number, fallback: string): string {
  const clean = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  return (clean || fallback).slice(0, max).trim();
}

// সংখ্যা পড়া (ভুল হলে বিকল্প), তারপর সীমার ভেতরে
function int(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return clamp(Number.isFinite(n) ? n : fallback, min, max);
}

// আজকের তারিখ YYYY-MM-DD (server-এর সময় অনুযায়ী, অর্থাৎ Dhaka)
function localDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// শুরু আর শেষের সময়: শুরুর দিনের রাত ১২টা থেকে শেষ দিনের রাত ১১:৫৯:৫৯ পর্যন্ত
function schedule(startDate: string | undefined, days: number) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let start = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1); // না দিলে কাল থেকে
  if (startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
    const [y, m, d] = startDate.split("-").map(Number);
    const parsed = new Date(y, m - 1, d);
    if (!Number.isNaN(parsed.getTime())) start = parsed < today ? today : parsed; // অতীতের তারিখ হলে আজ
  }
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + days, 0, 0, -1);
  return { startsAt: start, endsAt: end };
}

// URL-এর জন্য নাম: "Gadget Fest" → "gadget-fest" (শুধু ইংরেজি অক্ষর আর সংখ্যা)
function toAsciiSlug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70) || "ai-campaign";
}

@Injectable()
export class AiCampaignsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly browse: BrowseService, // agent-এর search_products tool
    private readonly categories: CategoriesService, // agent-এর list_categories tool
    private readonly gemini: GeminiClient,
  ) {}

  // মূল কাজ: Gemini থাকলে agent, না থাকলে (বা ব্যর্থ হলে) সহজ নিয়মে draft
  async draft(prompt: string) {
    const steps: AgentStep[] = [];
    let note: string;
    if (this.gemini.configured) {
      try {
        const plan = await this.runAgent(prompt, steps);
        return { mode: "gemini" as const, model: this.gemini.model, note: null, steps, campaign: await this.saveDraft(plan) };
      } catch (error) {
        if (error instanceof GeminiError) note = `Gemini was not available (${error.message}), so a simple rule-based draft was made instead.`;
        else if (error instanceof BadRequestException) note = `The AI's draft could not be used (${error.message}), so a simple rule-based draft was made instead.`;
        else throw error; // অন্য কোনো সমস্যা হলে আসল error
      }
    } else {
      note = "GEMINI_API_KEY is not set in backend/.env, so a simple rule-based draft was made instead.";
    }
    const plan = await this.offlinePlan(prompt, steps);
    return { mode: "offline" as const, model: null, note, steps, campaign: await this.saveDraft(plan) };
  }

  // ---------- Gemini agent: ডাকো → tool চালাও → ফল ফেরত দাও → আবার ডাকো ----------
  private async runAgent(prompt: string, steps: AgentStep[]): Promise<DraftPlan> {
    const contents: GeminiContent[] = [{ role: "user", parts: [{ text: prompt }] }];
    for (let turn = 0; turn < LIMITS.maxTurns; turn++) {
      const reply = await this.gemini.generate({
        systemInstruction: { parts: [{ text: systemPrompt(localDate(new Date())) }] },
        contents,
        tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
        toolConfig: { functionCallingConfig: { mode: "ANY" } }, // প্রতিবার কোনো একটা tool ডাকতেই হবে
        generationConfig: { temperature: 0.2 },
      });
      const calls = reply.parts.map((part) => part.functionCall).filter((call): call is NonNullable<GeminiPart["functionCall"]> => Boolean(call));
      if (calls.length === 0) throw new GeminiError("Gemini answered without using a tool");

      const final = calls.find((call) => call.name === "create_campaign_draft");
      if (final) {
        steps.push({ tool: final.name, input: final.args ?? {}, output: "draft ready to save" });
        return this.toPlan(final.args ?? {}); // শেষ ধাপ: draft
      }

      contents.push(reply); // model-এর উত্তর হুবহু ফেরত দিতে হয় (thought signature-সহ)
      const responses: GeminiPart[] = [];
      for (const call of calls) {
        const result = await this.runTool(call.name, call.args ?? {});
        steps.push({ tool: call.name, input: call.args ?? {}, output: result.summary });
        responses.push({ functionResponse: { ...(call.id ? { id: call.id } : {}), name: call.name, response: result.data } });
      }
      contents.push({ role: "user", parts: responses }); // tool-এর ফল Gemini-কে জানানো
    }
    throw new GeminiError(`Gemini did not finish within ${LIMITS.maxTurns} steps`);
  }

  // agent যে tool চায়, সেটা আমাদের backend-এ চালানো
  private async runTool(name: string, args: Record<string, unknown>): Promise<{ summary: string; data: Record<string, unknown> }> {
    if (name === "list_categories") {
      const tree = await this.categories.tree();
      return {
        summary: `${tree.length} categories`,
        data: {
          categories: tree.map((c) => ({
            slug: c.slug,
            name: c.name,
            productCount: c.productCount,
            children: c.children.map((k) => ({ slug: k.slug, name: k.name, productCount: k.productCount })),
          })),
        },
      };
    }
    if (name === "search_products") {
      const query = text(args.query, 100, "");
      const category = text(args.category, 100, "");
      const products = await this.searchProducts(query, category, typeof args.maxPrice === "number" ? args.maxPrice : undefined);
      return { summary: `${products.length} products for "${query || category || "all"}"`, data: { products } };
    }
    return { summary: `unknown tool "${name}"`, data: { error: `Unknown tool ${name}` } };
  }

  // search, category আর New Arrivals-এর একই BrowseService দিয়ে খোঁজা; দাম = campaign ছাড়া সাধারণ দাম
  private async searchProducts(query: string, category: string, maxPrice?: number) {
    const result = await this.browse.find({
      q: query || undefined,
      category: category || undefined,
      sort: query ? "best-match" : "best-selling",
      limit: 15,
    });
    return result.products
      .map((p) => ({ id: p.id, title: p.title, price: p.regularPrice ?? p.price, category: p.categoryName, stock: p.stockQuantity, sold: p.sold, rating: p.rating }))
      .filter((p) => maxPrice === undefined || p.price <= maxPrice);
  }

  // Gemini-র create_campaign_draft-এর input → পরিষ্কার পরিকল্পনা (সীমার বাইরে কিছু থাকলে ঠিক করে)
  private toPlan(args: Record<string, unknown>): DraftPlan {
    const products = Array.isArray(args.products) ? args.products : [];
    return {
      name: text(args.name, 80, "AI Campaign"),
      type: CAMPAIGN_TYPES.includes(args.type as CampaignType) ? (args.type as CampaignType) : "THEME_WEEK",
      title: text(args.title, 20, "BIG SALE"),
      subtitle: text(args.subtitle, 30, "Limited time offer"),
      description: text(args.description, 160, "Special prices on selected products."),
      tag: text(args.tag, 60, "Limited time"),
      theme: THEMES.includes(args.theme as Theme) ? (args.theme as Theme) : "default",
      startDate: typeof args.startDate === "string" ? args.startDate : undefined,
      durationDays: int(args.durationDays, LIMITS.minDays, LIMITS.maxDays, 7),
      products: products
        .filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
        .map((item) => ({ productId: text(item.productId, 100, ""), percentOff: int(item.percentOff, LIMITS.minPercent, LIMITS.maxPercent, 15) })),
    };
  }

  // ---------- Gemini ছাড়া: সহজ নিয়মে পরিকল্পনা ----------
  private async offlinePlan(prompt: string, steps: AgentStep[]): Promise<DraftPlan> {
    const request = readRequest(prompt);
    const found = new Map<string, Awaited<ReturnType<AiCampaignsService["searchProducts"]>>[number]>();
    for (const keyword of request.keywords) {
      const products = await this.searchProducts(keyword, "");
      steps.push({ tool: "search_products", input: { query: keyword }, output: `${products.length} products for "${keyword}"` });
      for (const product of products.slice(0, 4)) found.set(product.id, product); // প্রতিটা শব্দে সেরা ৪টা
    }
    if (found.size === 0) {
      const category = THEME_CATEGORY[request.theme] ?? "";
      const products = await this.searchProducts("", category); // কিছু না পেলে জনপ্রিয়গুলো
      steps.push({ tool: "search_products", input: category ? { category } : {}, output: `${products.length} best sellers` });
      for (const product of products.slice(0, 8)) found.set(product.id, product);
    }

    const name = offlineName(request);
    const plan: DraftPlan = {
      name,
      type: request.flash || request.durationDays <= 2 ? "FLASH_SALE" : "THEME_WEEK",
      title: name.toUpperCase().slice(0, 20),
      subtitle: `Up to ${request.percentOff}% off`,
      description: `${request.percentOff}% off ${found.size} selected products for ${request.durationDays} days.`,
      tag: `${request.durationDays} days only`,
      theme: request.theme,
      startDate: request.startsToday ? localDate(new Date()) : undefined,
      durationDays: request.durationDays,
      products: [...found.values()].slice(0, LIMITS.maxProducts).map((p) => ({ productId: p.id, percentOff: request.percentOff })),
    };
    steps.push({ tool: "create_campaign_draft", input: { name: plan.name, percentOff: request.percentOff, durationDays: plan.durationDays }, output: "draft ready to save" });
    return plan;
  }

  // ---------- নিয়ম মিলিয়ে draft save (এক transaction-এ: campaign + তার product) ----------
  private async saveDraft(plan: DraftPlan) {
    const wanted = plan.products.filter((item, i, all) => item.productId && all.findIndex((x) => x.productId === item.productId) === i);
    const found = await this.prisma.product.findMany({ where: { id: { in: wanted.map((item) => item.productId) } }, include: productInclude });
    const byId = new Map(found.filter(isVisible).map((product) => [product.id, product])); // শুধু বিক্রিযোগ্য product

    const items = wanted.slice(0, LIMITS.maxProducts).flatMap((item) => {
      const product = byId.get(item.productId);
      if (!product) return []; // AI ভুল id দিলে বাদ
      const percentOff = clamp(item.percentOff, LIMITS.minPercent, LIMITS.maxPercent);
      const dealPrice = Math.max(1, Math.round((product.price * (100 - percentOff)) / 100)); // সাধারণ দাম থেকে % কমিয়ে
      if (dealPrice >= product.price) return []; // দাম না কমলে deal নয়
      return [{ product, percentOff, dealPrice, stockLimit: clamp(product.stockQuantity, 1, 100) }];
    });
    if (items.length === 0) throw new BadRequestException("none of the chosen products exist in the store");

    const { startsAt, endsAt } = schedule(plan.startDate, plan.durationDays);
    const slug = await this.uniqueSlug(toAsciiSlug(plan.name));
    const images = items.map((item) => item.product.image).filter((src) => src.startsWith("/images/") || /^https?:\/\//.test(src)).slice(0, 3);

    const campaign = await this.prisma.$transaction(async (tx) => {
      const created = await tx.campaign.create({
        data: {
          slug,
          name: plan.name.length >= 3 ? plan.name : `${plan.name} Sale`,
          type: plan.type,
          tag: plan.tag,
          title: plan.title,
          subtitle: plan.subtitle,
          description: plan.description,
          background: BACKGROUNDS[plan.theme],
          images,
          startsAt,
          endsAt,
          isActive: false, // draft: admin দেখে "Turn on" না করা পর্যন্ত কোথাও দেখায় না
          showOnHome: true,
        },
      });
      await tx.campaignProduct.createMany({
        data: items.map((item, i) => ({
          campaignId: created.id,
          productId: item.product.id,
          dealPrice: item.dealPrice,
          stockLimit: item.stockLimit,
          sortOrder: i,
        })),
      });
      return created;
    });

    return {
      id: campaign.id,
      slug: campaign.slug,
      name: campaign.name,
      type: campaign.type,
      title: campaign.title,
      subtitle: campaign.subtitle,
      startsAt: campaign.startsAt.toISOString(),
      endsAt: campaign.endsAt.toISOString(),
      isActive: campaign.isActive,
      products: items.map((item) => ({
        productId: item.product.id,
        title: item.product.title,
        regularPrice: item.product.price,
        dealPrice: item.dealPrice,
        percentOff: item.percentOff,
      })),
    };
  }

  // একই নামের campaign থাকলে শেষে -2, -3 ...
  private async uniqueSlug(base: string): Promise<string> {
    for (let n = 1; n < 50; n++) {
      const slug = n === 1 ? base : `${base}-${n}`;
      const taken = await this.prisma.campaign.findUnique({ where: { slug }, select: { id: true } });
      if (!taken) return slug;
    }
    return `${base}-${Date.now()}`;
  }
}
