import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";

import { PrismaService } from "../prisma/prisma.service";

// homepage-এর কোন জায়গার category: বাম menu নাকি "Categories" tile
export type CategoryPlacement = "sidebar" | "tiles";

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
      icon: category.icon ?? "/images/mock/package.svg", // ছবি না থাকলে একটা সাধারণ ছবি
    }));
  }
}
