import { Module } from "@nestjs/common";

import { CustomerAuthController } from "./auth.controller";
import { CustomerAuthGuard, OptionalCustomerAuthGuard } from "./auth.guard";
import { CustomerAuthService } from "./auth.service";
import { CustomersController } from "./customers.controller";
import { CustomersService } from "./customers.service";

@Module({
  controllers: [CustomerAuthController, CustomersController],
  providers: [CustomerAuthService, CustomerAuthGuard, OptionalCustomerAuthGuard, CustomersService],
  exports: [CustomerAuthGuard, OptionalCustomerAuthGuard, CustomerAuthService],
})
export class CustomersModule {}
