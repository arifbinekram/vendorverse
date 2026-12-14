// Checkout page-এর হিসাব (quote): cart-এর প্রতিটা product এখন কত দামে, delivery কত, voucher-এ কত ছাড়, মোট কত।
// এখানে কিছু save হয় না — শুধু হিসাব। আসল order হলে Orders module একই নিয়মে আবার হিসাব করে save করে।
import { Injectable } from "@nestjs/common";

import { CampaignPricingService } from "../campaigns/campaign-pricing.service";
import { isVisible, productInclude } from "../campaigns/campaign-view";
import { SHIPPING_FEE_PER_STORE } from "../orders/orders.service";
import { PrismaService } from "../prisma/prisma.service";
import { VouchersService } from "../vouchers/vouchers.service";
import { QuoteDto } from "./checkout.dto";

@Injectable()
export class CheckoutService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pricing: CampaignPricingService, // campaign-এর দাম
    private readonly vouchers: VouchersService, // voucher-এর নিয়ম
  ) {}

  async quote(input: QuoteDto) {
    const ids = input.items.map((item) => item.productId);
    const found = await this.prisma.product.findMany({ where: { id: { in: ids } }, include: productInclude });
    const byId = new Map(found.filter(isVisible).map((product) => [product.id, product])); // শুধু বিক্রিযোগ্য product
    const deals = await this.pricing.getLiveDeals([...byId.keys()]); // কোনটা এখন campaign-এ

    let subtotal = 0; // product-গুলোর মোট দাম
    const storeNeedsShipping = new Map<string, boolean>(); // দোকান → delivery charge লাগবে কিনা
    const lines = input.items.map((item) => {
      const product = byId.get(item.productId);
      if (!product) return { productId: item.productId, available: false as const }; // product আর বিক্রি হয় না

      const deal = this.pricing.dealFor(deals, product.id, item.quantity); // campaign-এর দাম পাবে কিনা
      const unitPrice = deal?.dealPrice ?? product.price; // একটার দাম
      subtotal += unitPrice * item.quantity;

      // Delivery: Tashfiq-এর orders.service-এর একই নিয়ম — দোকানের কোনো product free delivery না হলে সেই দোকানে ৳60
      if (!product.freeDelivery) storeNeedsShipping.set(product.storeId, true);
      else if (!storeNeedsShipping.has(product.storeId)) storeNeedsShipping.set(product.storeId, false);

      return {
        productId: product.id,
        available: true as const,
        title: product.title,
        quantity: item.quantity,
        unitPrice, // এখনকার দাম (campaign থাকলে campaign-এর দাম)
        regularPrice: product.price, // campaign ছাড়া দাম
        lineTotal: unitPrice * item.quantity,
        campaignName: deal?.campaign.name ?? null, // কোন campaign-এর দাম পেল
        inStock: product.stockQuantity >= item.quantity, // এতগুলো stock-এ আছে কিনা
      };
    });
    const shippingFee = [...storeNeedsShipping.values()].filter(Boolean).length * SHIPPING_FEE_PER_STORE;

    // voucher দিলে যাচাই — ভুল হলে order আটকায় না, শুধু কারণটা দেখায়
    let voucher: { code: string; title: string; discount: number } | null = null;
    let voucherError: string | null = null;
    if (input.voucherCode) {
      const check = await this.vouchers.checkForCheckout(this.prisma, {
        code: input.voucherCode,
        visitorId: input.visitorId,
        subtotal,
        shippingFee,
      });
      if (check.ok) voucher = { code: check.code, title: check.title, discount: check.discount };
      else voucherError = check.message;
    }

    const discount = voucher?.discount ?? 0;
    return { lines, subtotal, shippingFee, discount, total: subtotal + shippingFee - discount, voucher, voucherError };
  }
}
