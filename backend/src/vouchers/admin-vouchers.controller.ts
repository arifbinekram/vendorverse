// Admin-এর voucher API — "x-admin-token" header লাগে
import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from "@nestjs/common";

import { AdminTokenGuard } from "../products/admin-token.guard";
import { VoucherDto } from "./voucher.dto";
import { VouchersService } from "./vouchers.service";

@Controller("admin/vouchers")
@UseGuards(AdminTokenGuard)
export class AdminVouchersController {
  constructor(private readonly vouchers: VouchersService) {}

  @Get() // সব voucher
  list() {
    return this.vouchers.adminList();
  }

  @Post() // নতুন voucher
  create(@Body() body: VoucherDto) {
    return this.vouchers.create(body);
  }

  @Put(":id") // পুরো voucher update
  update(@Param("id") id: string, @Body() body: VoucherDto) {
    return this.vouchers.update(id, body);
  }

  @Delete(":id") // voucher মুছে ফেলা
  remove(@Param("id") id: string) {
    return this.vouchers.remove(id);
  }
}
