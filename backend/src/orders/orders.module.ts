import { Module } from "@nestjs/common";

import { CustomersModule } from "../customers/customers.module";
import { AdminTokenGuard } from "../products/admin-token.guard";
import { OrdersController } from "./orders.controller";
import { OrdersService } from "./orders.service";

@Module({
  imports: [CustomersModule],
  controllers: [OrdersController],
  providers: [AdminTokenGuard, OrdersService],
})
export class OrdersModule {}
