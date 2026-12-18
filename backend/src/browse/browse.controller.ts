// Search, category আর New Arrivals page-এর product list API (token লাগে না)
import { ApiOperation } from "@nestjs/swagger";
import { Controller, Get, Query } from "@nestjs/common";

import { BrowseQueryDto } from "./browse.dto";
import { BrowseService } from "./browse.service";

@Controller("browse")
export class BrowseController {
  constructor(private readonly browse: BrowseService) {}

  // GET /api/browse?q=watch&sort=price-asc → মিলে যাওয়া product, category-র সংখ্যা আর দামের সীমা
  // GET /api/browse?category=electronic-devices → ওই category আর তার ছোট category-গুলোর product
  @ApiOperation({ summary: "Search, category page and New Arrivals: filters, six sort orders, category counts and price range" })
  @Get()
  find(@Query() query: BrowseQueryDto) {
    return this.browse.find(query);
  }
}
