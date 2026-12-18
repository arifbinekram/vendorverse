// Admin-এর campaign API — প্রতিটা request-এ "x-admin-token" header লাগে (Tashfiq-এর guard)
import { ApiOperation } from "@nestjs/swagger";
import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from "@nestjs/common";

import { AdminTokenGuard } from "../products/admin-token.guard";
import { CampaignDto, CampaignProductsDto } from "./campaign.dto";
import { CampaignsService } from "./campaigns.service";

@Controller("admin/campaigns")
@UseGuards(AdminTokenGuard) // token ভুল বা না থাকলে 401
export class AdminCampaignsController {
  constructor(private readonly campaigns: CampaignsService) {}

  @ApiOperation({ summary: "All campaigns, including ended and switched-off ones" })
  @Get() // সব campaign
  list() {
    return this.campaigns.adminList();
  }

  @ApiOperation({ summary: "One campaign with its products, for editing" })
  @Get(":id") // একটা campaign + তার product
  get(@Param("id") id: string) {
    return this.campaigns.adminGet(id);
  }

  @ApiOperation({ summary: "Create a campaign (end time must be after start time)" })
  @Post() // নতুন campaign
  create(@Body() body: CampaignDto) {
    return this.campaigns.create(body);
  }

  @ApiOperation({ summary: "Update a campaign" })
  @Put(":id") // পুরো campaign update
  update(@Param("id") id: string, @Body() body: CampaignDto) {
    return this.campaigns.update(id, body);
  }

  @ApiOperation({ summary: "Delete a campaign and its product list" })
  @Delete(":id") // campaign মুছে ফেলা
  remove(@Param("id") id: string) {
    return this.campaigns.remove(id);
  }

  @ApiOperation({ summary: "Replace the campaign's products (deal price must not exceed the normal price; saved in one transaction)" })
  @Put(":id/products") // campaign-এর product list বসানো
  setProducts(@Param("id") id: string, @Body() body: CampaignProductsDto) {
    return this.campaigns.setProducts(id, body);
  }
}
