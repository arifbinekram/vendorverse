// Customer-দের voucher API (token লাগে না)
import { Body, Controller, Get, HttpCode, Param, Post, Query } from "@nestjs/common";

import { VisitorDto } from "../common/visitor.dto";
import { RedeemVoucherDto, ValidateVoucherDto } from "./voucher.dto";
import { VouchersService } from "./vouchers.service";

@Controller("vouchers")
export class VouchersController {
  constructor(private readonly vouchers: VouchersService) {}

  // GET /api/vouchers → চলমান সব voucher; ?placement=home → শুধু homepage card-এর গুলো
  @Get()
  list(@Query("placement") placement?: string) {
    return this.vouchers.listLive(placement === "home");
  }

  // GET /api/vouchers/claimed?visitorId=... → এই visitor কোনগুলো নিয়েছে
  @Get("claimed")
  claimed(@Query() query: VisitorDto) {
    return this.vouchers.claimedIds(query.visitorId);
  }

  // POST /api/vouchers/validate → checkout-এ code যাচাই (Orders module-এর জন্য)
  @Post("validate")
  @HttpCode(200)
  validate(@Body() body: ValidateVoucherDto) {
    return this.vouchers.validate(body);
  }

  // POST /api/vouchers/redeem → order place হলে voucher used
  @Post("redeem")
  @HttpCode(200)
  redeem(@Body() body: RedeemVoucherDto) {
    return this.vouchers.redeem(body);
  }

  // POST /api/vouchers/:id/collect → "Collect" button
  @Post(":id/collect")
  @HttpCode(200)
  collect(@Param("id") id: string, @Body() body: VisitorDto) {
    return this.vouchers.collect(id, body.visitorId);
  }
}
