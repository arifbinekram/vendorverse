import { Module } from "@nestjs/common";

import { AdminTokenGuard } from "../products/admin-token.guard";
import { AdminCampaignsController } from "./admin-campaigns.controller";
import { CampaignsController } from "./campaigns.controller";
import { CampaignsService } from "./campaigns.service";

// Marketing Campaign module: customer API + admin API একসাথে
@Module({
  controllers: [CampaignsController, AdminCampaignsController],
  providers: [CampaignsService, AdminTokenGuard],
})
export class CampaignsModule {}
