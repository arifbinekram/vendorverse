import { Module } from "@nestjs/common";

import { AdminTokenGuard } from "../products/admin-token.guard";
import { AdminVouchersController } from "./admin-vouchers.controller";
import { VouchersController } from "./vouchers.controller";
import { VouchersService } from "./vouchers.service";

// Voucher module: collect, checkout যাচাই ও ব্যবহার, admin
@Module({
  controllers: [VouchersController, AdminVouchersController],
  providers: [VouchersService, AdminTokenGuard],
  exports: [VouchersService], // Checkout আর Orders module voucher যাচাই/ব্যবহার করে
})
export class VouchersModule {}
