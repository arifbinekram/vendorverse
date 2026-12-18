import { ApiOperation } from "@nestjs/swagger";
import { Body, Controller, Get, HttpCode, Post, Query } from "@nestjs/common";

import { VisitorDto } from "../common/visitor.dto";
import { CoinsService } from "./coins.service";

@Controller("coins")
export class CoinsController {
  constructor(private readonly coins: CoinsService) {}

  // GET /api/coins?visitorId=... → streak, মোট coin, আজ check-in হয়েছে কিনা
  @ApiOperation({ summary: "VV Coins balance, streak and whether today's check-in is done" })
  @Get()
  status(@Query() query: VisitorDto) {
    return this.coins.getStatus(query.visitorId);
  }

  // POST /api/coins/check-in → আজকের check-in
  @ApiOperation({ summary: "Daily check-in: once a day, 10 coins (50 on day 7)" })
  @Post("check-in")
  @HttpCode(200)
  checkIn(@Body() body: VisitorDto) {
    return this.coins.checkIn(body.visitorId);
  }
}
