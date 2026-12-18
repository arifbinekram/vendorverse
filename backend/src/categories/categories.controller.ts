import { ApiOperation, ApiQuery } from "@nestjs/swagger";
import { BadRequestException, Controller, Get, Param, Query } from "@nestjs/common";

import { CategoriesService } from "./categories.service";

@Controller("categories")
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  // GET /api/categories?placement=sidebar (বাম menu) বা ?placement=tiles ("Categories" অংশ)
  @ApiOperation({ summary: "Homepage categories: left menu (sidebar) or category tiles" })
  @ApiQuery({ name: "placement", required: true, enum: ["sidebar", "tiles"] })
  @Get()
  list(@Query("placement") placement?: string) {
    if (placement !== "sidebar" && placement !== "tiles") {
      throw new BadRequestException('placement must be "sidebar" or "tiles".');
    }
    return this.categories.list(placement);
  }

  // GET /api/categories/tree → সব category, বড়-ছোট সাজানো (/categories page)
  // (":slug"-এর আগে রাখতে হয়, নইলে "tree"-কে slug ভেবে নেবে)
  @ApiOperation({ summary: "All categories with sub-categories and product counts" })
  @Get("tree")
  tree() {
    return this.categories.tree();
  }

  // GET /api/categories/smartphones → একটা category-র নাম, বড় category আর ছোট category-গুলো
  @ApiOperation({ summary: "One category: parent (breadcrumb) and sub-categories" })
  @Get(":slug")
  detail(@Param("slug") slug: string) {
    return this.categories.detail(slug);
  }
}
