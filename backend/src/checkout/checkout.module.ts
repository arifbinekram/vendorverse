import { Module } from "@nestjs/common";

import { CampaignsModule } from "../campaigns/campaigns.module";
import { VouchersModule } from "../vouchers/vouchers.module";
import { CheckoutController } from "./checkout.controller";
import { CheckoutService } from "./checkout.service";

// Checkout-এর হিসাব: campaign-এর দাম + voucher-এর ছাড় একসাথে
@Module({
  imports: [CampaignsModule, VouchersModule], // এই দুই module-এর service লাগে
  controllers: [CheckoutController],
  providers: [CheckoutService],
})
export class CheckoutModule {}
