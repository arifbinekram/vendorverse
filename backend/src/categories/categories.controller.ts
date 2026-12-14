import { BadRequestException, Controller, Get, Param, Query } from "@nestjs/common";

import { CategoriesService } from "./categories.service";

@Controller("categories")
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  // GET /api/categories?placement=sidebar (বাম menu) বা ?placement=tiles ("Categories" অংশ)
  @Get()
  list(@Query("placement") placement?: string) {
    if (placement !== "sidebar" && placement !== "tiles") {
      throw new BadRequestException('placement must be "sidebar" or "tiles".');
    }
    return this.categories.list(placement);
  }

  // GET /api/categories/tree → সব category, বড়-ছোট সাজানো (/categories page)
  // (":slug"-এর আগে রাখতে হয়, নইলে "tree"-কে slug ভেবে নেবে)
  @Get("tree")
  tree() {
    return this.categories.tree();
  }

  // GET /api/categories/smartphones → একটা category-র নাম, বড় category আর ছোট category-গুলো
  @Get(":slug")
  detail(@Param("slug") slug: string) {
    return this.categories.detail(slug);
  }
}
