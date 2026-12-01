import { Module } from "@nestjs/common";

import { CoinsController } from "./coins.controller";
import { CoinsService } from "./coins.service";

// VV Coins daily check-in (homepage-এর ডান পাশের card)
@Module({
  controllers: [CoinsController],
  providers: [CoinsService],
})
export class CoinsModule {}
