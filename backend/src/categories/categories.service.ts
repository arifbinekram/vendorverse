import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";

import { PrismaService } from "../prisma/prisma.service";

// homepage-এর কোন জায়গার category: বাম menu নাকি "Categories" tile
export type CategoryPlacement = "sidebar" | "tiles";

const DEFAULT_ICON = "/images/mock/package.svg"; // ছবি না থাকলে একটা সাধারণ ছবি

// rank থাকলে rank-এর ক্রমে, rank না থাকলে (admin-এর নতুন category) নামের ক্রমে শেষে
const bySidebarRank: Prisma.CategoryOrderByWithRelationInput[] = [{ sidebarRank: { sort: "asc", nulls: "last" } }, { name: "asc" }];
const byTileRank: Prisma.CategoryOrderByWithRelationInput[] = [{ tileRank: { sort: "asc", nulls: "last" } }, { name: "asc" }];

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  // rank দেওয়া category-গুলো rank-এর ক্রমে (rank না থাকলে সেখানে দেখায় না)
  async list(placement: CategoryPlacement) {
    const query: Prisma.CategoryFindManyArgs =
      placement === "sidebar"
        ? { where: { sidebarRank: { not: null } }, orderBy: { sidebarRank: "asc" } }
        : { where: { tileRank: { not: null } }, orderBy: { tileRank: "asc" } };
    const categories = await this.prisma.category.findMany(query);
    return categories.map((category) => ({
      slug: category.slug,
      name: category.name,
      icon: category.icon ?? DEFAULT_ICON,
    }));
  }

  // /categories page: সব বড় category, প্রতিটার ভেতরে ছোট category, আর কয়টা product আছে
  async tree() {
    const [parents, counts] = await Promise.all([
      this.prisma.category.findMany({
        where: { parentId: null }, // শুধু বড় category
        include: { children: { orderBy: byTileRank } },
        orderBy: bySidebarRank,
      }),
      this.productCounts(),
    ]);
    return parents.map((parent) => {
      const children = parent.children.map((child) => ({
        slug: child.slug,
        name: child.name,
        icon: child.icon ?? DEFAULT_ICON,
        productCount: counts.get(child.id) ?? 0,
      }));
      const own = counts.get(parent.id) ?? 0; // সরাসরি বড় category-তে যেগুলো আছে
      return {
        slug: parent.slug,
        name: parent.name,
        icon: parent.icon ?? DEFAULT_ICON,
        description: parent.description,
        productCount: own + children.reduce((sum, child) => sum + child.productCount, 0), // নিজের + ছোটগুলোর
        children,
      };
    });
  }

  // /category/[slug] page-এর উপরের অংশ: নাম, বর্ণনা, বড় category (breadcrumb) আর ছোট category-র chip
  async detail(slug: string) {
    const category = await this.prisma.category.findUnique({
      where: { slug },
      include: { parent: true, children: { orderBy: byTileRank } },
    });
    if (!category) throw new NotFoundException("Category not found."); // ভুল slug → 404
    return {
      slug: category.slug,
      name: category.name,
      icon: category.icon ?? DEFAULT_ICON,
      description: category.description,
      parent: category.parent ? { slug: category.parent.slug, name: category.parent.name } : null,
      children: category.children.map((child) => ({ slug: child.slug, name: child.name, icon: child.icon ?? DEFAULT_ICON })),
    };
  }

  // categoryId → কয়টা বিক্রিযোগ্য product (একটা groupBy query-তে সব category-র সংখ্যা)
  private async productCounts(): Promise<Map<string, number>> {
    const groups = await this.prisma.product.groupBy({
      by: ["categoryId"],
      where: { status: "ACTIVE", store: { is: { status: "ACTIVE", vendor: { is: { status: "ACTIVE" } } } } },
      _count: { _all: true },
    });
    return new Map(groups.map((group) => [group.categoryId, group._count._all]));
  }
}
