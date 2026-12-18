// Customer-দের জন্য campaign API (token লাগে না)
import { ApiOperation, ApiQuery } from "@nestjs/swagger";
import { Controller, Get, Param, Query } from "@nestjs/common";

import { CampaignsService } from "./campaigns.service";

@Controller("campaigns")
export class CampaignsController {
  constructor(private readonly campaigns: CampaignsService) {}

  // GET /api/campaigns?placement=home → homepage banner; GET /api/campaigns → চলমান + আসন্ন সব
  @ApiOperation({ summary: "Live and upcoming campaigns (placement=home: homepage banners only)" })
  @ApiQuery({ name: "placement", required: false, enum: ["home"] })
  @Get()
  list(@Query("placement") placement?: string) {
    return placement === "home" ? this.campaigns.listHomeBanners() : this.campaigns.listOpen();
  }

  // GET /api/campaigns/current/flash-sale → homepage-এর Flash Sale
  // (দুই অংশের path, তাই "flash-sale" slug-এর campaign page-এর সাথে গুলিয়ে যায় না)
  @ApiOperation({ summary: "Current Flash Sale: products, deal prices and end time for the countdown" })
  @Get("current/flash-sale")
  flashSale() {
    return this.campaigns.getFlashSale();
  }

  // GET /api/campaigns/12-12-grand-sale → campaign page-এর সব data
  @ApiOperation({ summary: "One campaign page: banner, products with deal prices, vouchers" })
  @Get(":slug")
  bySlug(@Param("slug") slug: string) {
    return this.campaigns.getBySlug(slug);
  }
}
