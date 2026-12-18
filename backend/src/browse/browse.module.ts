import { Module } from "@nestjs/common";

import { CampaignsModule } from "../campaigns/campaigns.module";
import { BrowseController } from "./browse.controller";
import { BrowseService } from "./browse.service";

// Homepage থেকে product খোঁজা: search, category page, New Arrivals
@Module({
  imports: [CampaignsModule], // campaign-এর দাম বসাতে
  controllers: [BrowseController],
  providers: [BrowseService],
  exports: [BrowseService], // AI Campaign Assistant-এর search_products tool এটা ব্যবহার করে
})
export class BrowseModule {}
