import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";

import { CampaignPricingService } from "../campaigns/campaign-pricing.service";
import { PrismaService } from "../prisma/prisma.service";
import { CreateProductDto } from "./create-product.dto";

const activeProductWhere: Prisma.ProductWhereInput = {
  status: "ACTIVE",
  store: { is: { status: "ACTIVE", vendor: { is: { status: "ACTIVE" } } } },
};

const productInclude = {
  category: true,
  store: { include: { vendor: true } },
} as const;

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly campaignPricing: CampaignPricingService, // Marketing Campaign (Arif): campaign চললে campaign-এর দাম
  ) {}

  listProducts() {
    return this.prisma.product
      .findMany({
        where: activeProductWhere,
        include: productInclude,
        orderBy: { createdAt: "desc" },
      })
      .then((products) => this.campaignPricing.withDealPrices(products.map((product) => this.toProductResponse(product))));
  }

  listFlashSaleProducts() {
    return this.prisma.product
      .findMany({
        where: { ...activeProductWhere, isFlashSale: true },
        include: productInclude,
        orderBy: { createdAt: "desc" },
      })
      .then((products) => this.campaignPricing.withDealPrices(products.map((product) => this.toProductResponse(product))));
  }

  async getProductBySlug(slug: string) {
    const product = await this.prisma.product.findFirst({
      where: { ...activeProductWhere, slug },
      include: productInclude,
    });
    if (!product) {
      throw new NotFoundException("Product not found.");
    }

    const familyId = product.category.parentId ?? product.categoryId; // Arif: ছোট category হলে তার বড় category-র পরিবার
    const related = await this.prisma.product.findMany({
      where: {
        ...activeProductWhere,
        category: { is: { OR: [{ id: familyId }, { parentId: familyId }] } }, // একই পরিবারের product
        id: { not: product.id },
      },
      include: productInclude,
      orderBy: { createdAt: "desc" },
      take: 4,
    });

    const [main, ...relatedProducts] = await this.campaignPricing.withDealPrices([product, ...related].map((item) => this.toProductResponse(item))); // Arif: campaign-এর দাম
    return { ...main, relatedProducts };
  }

  async createProduct(input: CreateProductDto) {
    const titleSlug = this.toSlug(input.title);
    const baseSlug = titleSlug || `product-${randomUUID().slice(0, 8)}`;
    const vendorSlug = this.toSlug(input.vendorName);
    const storeSlug = this.toSlug(input.store);
    const categorySlug = this.toSlug(input.category);

    try {
      const product = await this.prisma.$transaction(async (transaction) => {
        const vendor = await transaction.vendor.upsert({
          where: { slug: vendorSlug },
          update: {},
          create: { slug: vendorSlug, displayName: input.vendorName },
        });
        if (vendor.status !== "ACTIVE") {
          throw new ConflictException("Products cannot be added for a suspended vendor.");
        }
        const store = await transaction.store.upsert({
          where: { vendorId_slug: { vendorId: vendor.id, slug: storeSlug } },
          update: { location: input.location },
          create: {
            vendorId: vendor.id,
            slug: storeSlug,
            name: input.store,
            location: input.location,
          },
        });
        if (store.status !== "ACTIVE") {
          throw new ConflictException("Products cannot be added to an inactive store.");
        }
        const category = await transaction.category.upsert({
          where: { slug: categorySlug },
          update: {},
          create: {
            slug: categorySlug,
            name: this.toDisplayName(input.category),
          },
        });

        // Keep URLs unambiguous if another store already uses the same product slug.
        const slugTakenByOtherStore = await transaction.product.findFirst({
          where: { slug: baseSlug, storeId: { not: store.id } },
          select: { id: true },
        });
        const slug = slugTakenByOtherStore ? `${baseSlug}-${randomUUID().slice(0, 6)}` : baseSlug;

        return transaction.product.create({
          data: {
            title: input.title,
            slug,
            image: input.image,
            imageBg: input.imageBg ?? "#f4f3f8",
            price: input.price,
            originalPrice: input.originalPrice,
            categoryId: category.id,
            storeId: store.id,
            stockQuantity: input.stockQuantity,
            isMall: input.isMall,
            freeDelivery: input.freeDelivery,
            isFlashSale: input.isFlashSale,
            soldPercent: input.soldPercent,
            brand: input.brand,
            description: input.description,
            images: input.images ?? [],
            specifications: input.specifications as Prisma.InputJsonValue | undefined,
            warranty: input.warranty,
            returnDays: input.returnDays ?? 14,
          },
          include: productInclude,
        });
      });
      return this.toProductResponse(product);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException("A product with this title already exists in this store.");
      }
      throw error;
    }
  }

  private toSlug(value: string): string {
    return value
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\p{L}\p{N}\p{M}]+/gu, "-")
      .replace(/^-|-$/g, "");
  }

  private toDisplayName(value: string): string {
    return value
      .split(/[-\s]+/)
      .filter(Boolean)
      .map((part) => part[0].toUpperCase() + part.slice(1))
      .join(" ");
  }

  private toProductResponse<T extends {
    category: { slug: string; name: string };
    store: { name: string; location: string; description: string | null; logoUrl: string | null; vendor: { displayName: string } };
  }>(product: T) {
    return {
      ...product,
      category: product.category.slug,
      categoryName: product.category.name,
      store: product.store.name,
      storeDescription: product.store.description,
      storeLogoUrl: product.store.logoUrl,
      vendor: product.store.vendor.displayName,
      location: product.store.location,
    };
  }
}