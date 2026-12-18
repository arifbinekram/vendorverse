// Checkout page-এর API (token লাগে না)
import { ApiOperation } from "@nestjs/swagger";
import { Body, Controller, HttpCode, Post } from "@nestjs/common";

import { QuoteDto } from "./checkout.dto";
import { CheckoutService } from "./checkout.service";

@Controller("checkout")
export class CheckoutController {
  constructor(private readonly checkout: CheckoutService) {}

  // POST /api/checkout/quote → cart-এর এখনকার দাম, delivery, voucher-এর ছাড় আর মোট
  @ApiOperation({ summary: "Checkout summary: campaign prices, shipping, voucher discount and total (same rules as the real order)" })
  @Post("quote")
  @HttpCode(200) // কিছু তৈরি হয় না, শুধু হিসাব → 200
  quote(@Body() body: QuoteDto) {
    return this.checkout.quote(body);
  }
}
