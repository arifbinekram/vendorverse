import { Module } from "@nestjs/common";

import { CampaignsModule } from "../campaigns/campaigns.module";
import { AdminTokenGuard } from "./admin-token.guard";
import { ProductsController } from "./products.controller";
import { ProductsService } from "./products.service";

@Module({
  imports: [CampaignsModule], // Marketing Campaign (Arif): campaign-এর দাম
  controllers: [ProductsController],
  providers: [AdminTokenGuard, ProductsService],
})
export class ProductsModule {}
