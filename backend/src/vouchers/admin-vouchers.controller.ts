// Admin-এর voucher API — "x-admin-token" header লাগে
import { ApiOperation } from "@nestjs/swagger";
import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from "@nestjs/common";

import { AdminTokenGuard } from "../products/admin-token.guard";
import { VoucherDto } from "./voucher.dto";
import { VouchersService } from "./vouchers.service";

@Controller("admin/vouchers")
@UseGuards(AdminTokenGuard)
export class AdminVouchersController {
  constructor(private readonly vouchers: VouchersService) {}

  @ApiOperation({ summary: "All vouchers" })
  @Get() // সব voucher
  list() {
    return this.vouchers.adminList();
  }

  @ApiOperation({ summary: "Create a voucher" })
  @Post() // নতুন voucher
  create(@Body() body: VoucherDto) {
    return this.vouchers.create(body);
  }

  @ApiOperation({ summary: "Update a voucher" })
  @Put(":id") // পুরো voucher update
  update(@Param("id") id: string, @Body() body: VoucherDto) {
    return this.vouchers.update(id, body);
  }

  @ApiOperation({ summary: "Delete a voucher" })
  @Delete(":id") // voucher মুছে ফেলা
  remove(@Param("id") id: string) {
    return this.vouchers.remove(id);
  }
}
