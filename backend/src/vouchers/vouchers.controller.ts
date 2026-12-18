// Customer-দের voucher API (token লাগে না)
import { ApiOperation, ApiQuery } from "@nestjs/swagger";
import { Body, Controller, Get, HttpCode, Param, Post, Query } from "@nestjs/common";

import { VisitorDto } from "../common/visitor.dto";
import { VouchersService } from "./vouchers.service";

@Controller("vouchers")
export class VouchersController {
  constructor(private readonly vouchers: VouchersService) {}

  // GET /api/vouchers → চলমান সব voucher; ?placement=home → শুধু homepage card-এর গুলো
  @ApiOperation({ summary: "Live vouchers (placement=home: homepage cards only)" })
  @ApiQuery({ name: "placement", required: false, enum: ["home"] })
  @Get()
  list(@Query("placement") placement?: string) {
    return this.vouchers.listLive(placement === "home");
  }

  // GET /api/vouchers/claimed?visitorId=... → এই visitor কোনগুলো নিয়েছে
  @ApiOperation({ summary: "Voucher ids this visitor has collected" })
  @Get("claimed")
  claimed(@Query() query: VisitorDto) {
    return this.vouchers.claimedIds(query.visitorId);
  }

  // POST /api/vouchers/:id/collect → "Collect" button
  @ApiOperation({ summary: "Collect a voucher (once per visitor, limited quantity, in one transaction)" })
  @Post(":id/collect")
  @HttpCode(200)
  collect(@Param("id") id: string, @Body() body: VisitorDto) {
    return this.vouchers.collect(id, body.visitorId);
  }
}
