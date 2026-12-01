// Admin-এর campaign API — প্রতিটা request-এ "x-admin-token" header লাগে (Tashfiq-এর guard)
import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from "@nestjs/common";

import { AdminTokenGuard } from "../products/admin-token.guard";
import { CampaignDto, CampaignProductsDto } from "./campaign.dto";
import { CampaignsService } from "./campaigns.service";

@Controller("admin/campaigns")
@UseGuards(AdminTokenGuard) // token ভুল বা না থাকলে 401
export class AdminCampaignsController {
  constructor(private readonly campaigns: CampaignsService) {}

  @Get() // সব campaign
  list() {
    return this.campaigns.adminList();
  }

  @Get(":id") // একটা campaign + তার product
  get(@Param("id") id: string) {
    return this.campaigns.adminGet(id);
  }

  @Post() // নতুন campaign
  create(@Body() body: CampaignDto) {
    return this.campaigns.create(body);
  }

  @Put(":id") // পুরো campaign update
  update(@Param("id") id: string, @Body() body: CampaignDto) {
    return this.campaigns.update(id, body);
  }

  @Delete(":id") // campaign মুছে ফেলা
  remove(@Param("id") id: string) {
    return this.campaigns.remove(id);
  }

  @Put(":id/products") // campaign-এর product list বসানো
  setProducts(@Param("id") id: string, @Body() body: CampaignProductsDto) {
    return this.campaigns.setProducts(id, body);
  }
}
