import { Module } from "@nestjs/common";

import { CampaignsModule } from "../campaigns/campaigns.module";
import { CustomersModule } from "../customers/customers.module";
import { AdminTokenGuard } from "../products/admin-token.guard";
import { VouchersModule } from "../vouchers/vouchers.module";
import { DeliveryTrackingService } from "./delivery-tracking.service";
import { OrdersController } from "./orders.controller";
import { OrdersService } from "./orders.service";

@Module({
  imports: [CustomersModule, CampaignsModule, VouchersModule], // Campaigns + Vouchers: Marketing Campaign (Arif)
  controllers: [OrdersController],
  providers: [AdminTokenGuard, OrdersService, DeliveryTrackingService],
})
export class OrdersModule {}
