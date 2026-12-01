// Campaign-এর সব কাজ: homepage banner, Flash Sale, campaign page, আর admin-এর create/update/delete
import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";

import { PrismaService } from "../prisma/prisma.service";
import { toVoucherView } from "../vouchers/voucher-view";
import { CampaignDto, CampaignProductsDto } from "./campaign.dto";
import {
  campaignItemsQuery,
  isVisible,
  liveCampaignWhere,
  productInclude,
  toCampaignProductView,
  toCampaignSummary,
  toProductView,
} from "./campaign-view";

// "12.12 Grand Sale" → "12-12-grand-sale"
function toSlug(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, "-")
    .replace(/^-|-$/g, "");
}

@Injectable()
export class CampaignsService {
  constructor(private readonly prisma: PrismaService) {}

  // Homepage-এর banner slider: এখন চলমান আর "showOnHome" দেওয়া campaign, sortOrder ক্রমে
  async listHomeBanners() {
    const now = new Date();
    const campaigns = await this.prisma.campaign.findMany({
      where: { ...liveCampaignWhere(now), showOnHome: true },
      orderBy: [{ sortOrder: "asc" }, { startsAt: "asc" }],
    });
    return campaigns.map((campaign) => toCampaignSummary(campaign, now));
  }

  // /campaigns page: চলমান + আসন্ন (যেগুলো এখনো শেষ হয়নি)
  async listOpen() {
    const now = new Date();
    const campaigns = await this.prisma.campaign.findMany({
      where: { isActive: true, endsAt: { gte: now } },
      orderBy: [{ startsAt: "asc" }, { sortOrder: "asc" }],
      include: { _count: { select: { products: true, vouchers: true } } },
    });
    return campaigns.map((campaign) => ({
      ...toCampaignSummary(campaign, now),
      productCount: campaign._count.products,
      voucherCount: campaign._count.vouchers,
    }));
  }

  // Homepage-এর Flash Sale অংশ: চলমান FLASH_SALE campaign আর তার product
  async getFlashSale() {
    const now = new Date();
    const campaign = await this.prisma.campaign.findFirst({
      where: { ...liveCampaignWhere(now), type: "FLASH_SALE" },
      orderBy: { endsAt: "asc" }, // একাধিক থাকলে যেটা আগে শেষ হবে
      include: { products: campaignItemsQuery },
    });
    if (!campaign) return { campaign: null, products: [] }; // কোনো Flash Sale চলছে না → homepage section লুকাবে

    // Tashfiq-এর "Add product" form-এ "Include in Flash Sale" দেওয়া product-গুলোও সবার আগে দেখাই
    const fromForm = await this.prisma.product.findMany({
      where: { isFlashSale: true },
      include: productInclude,
      orderBy: { createdAt: "desc" },
    });
    const inCampaign = new Set(campaign.products.map((item) => item.productId)); // campaign-এ আগে থেকেই আছে
    const formProducts = fromForm
      .filter((product) => isVisible(product) && !inCampaign.has(product.id))
      .map((product) => ({ ...toProductView(product), soldPercent: product.soldPercent }));
    const campaignProducts = campaign.products.filter((item) => isVisible(item.product)).map(toCampaignProductView);

    return { campaign: toCampaignSummary(campaign, now), products: [...formProducts, ...campaignProducts] };
  }

  // Campaign page (/campaign/:slug): campaign, তার product আর voucher
  async getBySlug(slug: string) {
    const now = new Date();
    const campaign = await this.prisma.campaign.findUnique({
      where: { slug },
      include: {
        products: campaignItemsQuery,
        vouchers: { where: { isActive: true }, orderBy: { minSpend: "asc" } },
      },
    });
    if (!campaign || !campaign.isActive) throw new NotFoundException("Campaign not found."); // বন্ধ campaign customer দেখবে না

    return {
      campaign: toCampaignSummary(campaign, now),
      products: campaign.products.filter((item) => isVisible(item.product)).map(toCampaignProductView),
      vouchers: campaign.vouchers.map((voucher) =>
        toVoucherView({ ...voucher, campaign: { slug: campaign.slug, name: campaign.name } }, now),
      ),
    };
  }

  // ---------------- Admin ----------------

  // সব campaign (শেষ হয়ে যাওয়া আর বন্ধগুলোও), নতুনটা আগে
  async adminList() {
    const now = new Date();
    const campaigns = await this.prisma.campaign.findMany({
      orderBy: [{ startsAt: "desc" }],
      include: { _count: { select: { products: true, vouchers: true } } },
    });
    return campaigns.map((campaign) => ({
      ...toCampaignSummary(campaign, now),
      productCount: campaign._count.products,
      voucherCount: campaign._count.vouchers,
    }));
  }

  // একটা campaign edit করার জন্য: সব field + product list
  async adminGet(id: string) {
    const campaign = await this.prisma.campaign.findUnique({ where: { id }, include: { products: campaignItemsQuery } });
    if (!campaign) throw new NotFoundException("Campaign not found.");
    return {
      ...toCampaignSummary(campaign),
      items: campaign.products.map((item) => ({
        productId: item.productId,
        title: item.product.title,
        image: item.product.image,
        regularPrice: item.product.price,
        dealPrice: item.dealPrice,
        stockLimit: item.stockLimit,
        soldCount: item.soldCount,
      })),
    };
  }

  // নতুন campaign
  async create(input: CampaignDto) {
    const data = this.toData(input);
    try {
      return toCampaignSummary(await this.prisma.campaign.create({ data }));
    } catch (error) {
      this.rethrow(error);
    }
  }

  // পুরো campaign update
  async update(id: string, input: CampaignDto) {
    await this.ensureExists(id);
    const data = this.toData(input);
    try {
      return toCampaignSummary(await this.prisma.campaign.update({ where: { id }, data }));
    } catch (error) {
      this.rethrow(error);
    }
  }

  // campaign মুছে ফেলা — তার product list-ও মুছে যায় (Cascade), voucher থেকে যায় (campaignId = null)
  async remove(id: string) {
    await this.ensureExists(id);
    await this.prisma.campaign.delete({ where: { id } });
    return { deleted: true };
  }

  // campaign-এর product list নতুন করে বসানো (আগেরটা মুছে)
  async setProducts(id: string, input: CampaignProductsDto) {
    await this.ensureExists(id);
    const ids = input.items.map((item) => item.productId);
    if (new Set(ids).size !== ids.length) throw new BadRequestException("The same product is added twice.");

    const products = await this.prisma.product.findMany({
      where: { id: { in: ids } },
      select: { id: true, title: true, price: true },
    });
    const byId = new Map(products.map((product) => [product.id, product]));
    for (const item of input.items) {
      const product = byId.get(item.productId);
      if (!product) throw new BadRequestException(`Product ${item.productId} does not exist.`);
      if (item.dealPrice > product.price) {
        throw new BadRequestException(`Deal price of "${product.title}" must not be higher than ৳${product.price}.`);
      }
      if ((item.soldCount ?? 0) > item.stockLimit) {
        throw new BadRequestException(`Sold count of "${product.title}" is higher than its campaign stock.`);
      }
    }

    // দুইটা কাজ একসাথে (transaction): একটা fail করলে কোনোটাই হবে না
    await this.prisma.$transaction([
      this.prisma.campaignProduct.deleteMany({ where: { campaignId: id } }),
      this.prisma.campaignProduct.createMany({
        data: input.items.map((item, i) => ({
          campaignId: id,
          productId: item.productId,
          dealPrice: item.dealPrice,
          stockLimit: item.stockLimit,
          soldCount: item.soldCount ?? 0,
          sortOrder: i, // admin যে ক্রমে দিয়েছে
        })),
      }),
    ]);
    return this.adminGet(id);
  }

  // form-এর data → database-এর data (সময় ঠিক আছে কিনা দেখে)
  private toData(input: CampaignDto) {
    const startsAt = new Date(input.startsAt);
    const endsAt = new Date(input.endsAt);
    if (endsAt <= startsAt) throw new BadRequestException("End time must be after the start time.");
    return {
      slug: input.slug?.trim() || toSlug(input.name), // slug না দিলে নাম থেকে
      name: input.name.trim(),
      type: input.type,
      tag: input.tag.trim(),
      title: input.title.trim(),
      subtitle: input.subtitle.trim(),
      description: input.description.trim(),
      ctaLabel: input.ctaLabel?.trim() || "Shop Now",
      background: input.background.trim(),
      images: input.images,
      startsAt,
      endsAt,
      isActive: input.isActive ?? true,
      showOnHome: input.showOnHome ?? true,
      sortOrder: input.sortOrder ?? 0,
    };
  }

  // id-র campaign না থাকলে 404
  private async ensureExists(id: string) {
    const found = await this.prisma.campaign.findUnique({ where: { id }, select: { id: true } });
    if (!found) throw new NotFoundException("Campaign not found.");
  }

  // একই slug দুইবার হলে Prisma P2002 দেয় → বোঝার মতো 409 error
  private rethrow(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ConflictException("Another campaign already uses this slug.");
    }
    throw error;
  }
}
