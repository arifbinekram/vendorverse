import { Module } from "@nestjs/common";

import { CampaignsModule } from "./campaigns/campaigns.module";
import { CategoriesModule } from "./categories/categories.module";
import { CoinsModule } from "./coins/coins.module";
import { HealthController } from "./health.controller";
import { PrismaModule } from "./prisma/prisma.module";
import { ProductsModule } from "./products/products.module";
import { VouchersModule } from "./vouchers/vouchers.module";
import { CustomersModule } from "./customers/customers.module";
import { OrdersModule } from "./orders/orders.module";

// পুরো backend-এর মূল module — প্রতিটা feature-এর module এখানে যোগ হয়
@Module({
  imports: [
    PrismaModule, // database (সব module ব্যবহার করে)
    ProductsModule, // Tashfiq: product
    CategoriesModule, // Arif: homepage-এর category
    CampaignsModule, // Arif: marketing campaign
    VouchersModule, // Arif: voucher
    CoinsModule, // Arif: VV Coins check-in
    CustomersModule,
    OrdersModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
