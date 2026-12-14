import { Module } from "@nestjs/common";

import { AdminTokenGuard } from "../products/admin-token.guard";
import { AdminCampaignsController } from "./admin-campaigns.controller";
import { CampaignPricingService } from "./campaign-pricing.service";
import { CampaignsController } from "./campaigns.controller";
import { CampaignsService } from "./campaigns.service";

// Marketing Campaign module: customer API + admin API একসাথে
@Module({
  controllers: [CampaignsController, AdminCampaignsController],
  providers: [CampaignsService, CampaignPricingService, AdminTokenGuard],
  exports: [CampaignPricingService], // Products, Orders আর Checkout module campaign-এর দাম এখান থেকে নেয়
})
export class CampaignsModule {}
