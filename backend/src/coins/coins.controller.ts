import { Body, Controller, Get, HttpCode, Post, Query } from "@nestjs/common";

import { VisitorDto } from "../common/visitor.dto";
import { CoinsService } from "./coins.service";

@Controller("coins")
export class CoinsController {
  constructor(private readonly coins: CoinsService) {}

  // GET /api/coins?visitorId=... → streak, মোট coin, আজ check-in হয়েছে কিনা
  @Get()
  status(@Query() query: VisitorDto) {
    return this.coins.getStatus(query.visitorId);
  }

  // POST /api/coins/check-in → আজকের check-in
  @Post("check-in")
  @HttpCode(200)
  checkIn(@Body() body: VisitorDto) {
    return this.coins.checkIn(body.visitorId);
  }
}
