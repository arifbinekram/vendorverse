import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { OrderStatus, Prisma } from "@prisma/client";
import { randomBytes } from "node:crypto";

import { CampaignPricingService, type LiveDeal } from "../campaigns/campaign-pricing.service";
import { PrismaService } from "../prisma/prisma.service";
import { VouchersService } from "../vouchers/vouchers.service";
import { CreateOrderDto, GuestOrderLookupDto, UpdateOrderDto } from "./orders.dto";

export const SHIPPING_FEE_PER_STORE = 60; // Arif-এর checkout quote-ও এই একই সংখ্যা ব্যবহার করে

const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

const orderIncludes = {
  items: true,
  statusHistory: { orderBy: { createdAt: "asc" as const } },
};

// Admin-only summary; never includes the token hash or coordinates.
const trackingSummary = { select: { riderName: true, locationUpdatedAt: true, endedAt: true } };

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly campaignPricing: CampaignPricingService, // Marketing Campaign (Arif): campaign-এর দাম
    private readonly vouchers: VouchersService, // Marketing Campaign (Arif): voucher-এর ছাড়
  ) {}

  async createOrder(input: CreateOrderDto, customerId?: string) {
    if ((input.latitude === undefined) !== (input.longitude === undefined)) {
      throw new BadRequestException("Both map coordinates are required together.");
    }
    const productIds = input.items.map((item) => item.productId);
    if (new Set(productIds).size !== productIds.length) {
      throw new BadRequestException("Each product must appear only once in the cart.");
    }

    return this.prisma.$transaction(async (transaction) => {
      const products = await transaction.product.findMany({
        where: {
          id: { in: productIds },
          status: "ACTIVE",
          store: { is: { status: "ACTIVE", vendor: { is: { status: "ACTIVE" } } } },
        },
        include: { store: true },
      });
      if (products.length !== input.items.length) {
        throw new ConflictException("One or more products are no longer available.");
      }

      const productById = new Map(products.map((product) => [product.id, product]));
      const deals = await this.campaignPricing.getLiveDeals(productIds, transaction); // Marketing Campaign: চলমান campaign-এর দাম
      const dealSales: { deal: LiveDeal; quantity: number }[] = []; // Marketing Campaign: কোন deal-এ কয়টা বিক্রি
      let subtotal = 0;
      const storeShipping = new Map<string, boolean>();
      const orderItems: Prisma.OrderItemCreateWithoutOrderInput[] = [];

      for (const item of input.items) {
        const product = productById.get(item.productId);
        if (!product) throw new ConflictException("A product is no longer available.");
        if (product.stockQuantity < item.quantity) {
          throw new ConflictException(`Only ${product.stockQuantity} left for "${product.title}".`);
        }

        const deal = this.campaignPricing.dealFor(deals, product.id, item.quantity); // Marketing Campaign
        const unitPrice = deal?.dealPrice ?? product.price; // campaign চললে campaign-এর দাম, নইলে সাধারণ দাম
        if (deal) dealSales.push({ deal, quantity: item.quantity });
        subtotal += unitPrice * item.quantity;
        if (!Number.isSafeInteger(subtotal) || subtotal > 2_147_483_647) {
          throw new BadRequestException("The order total is too large to process.");
        }
        if (!product.freeDelivery) storeShipping.set(product.storeId, true);
        else if (!storeShipping.has(product.storeId)) storeShipping.set(product.storeId, false);
        orderItems.push({
          product: { connect: { id: product.id } },
          productTitle: product.title,
          productImage: product.image,
          storeName: product.store.name,
          unitPrice,
          quantity: item.quantity,
        });
      }

      const shippingFee = [...storeShipping.values()].filter(Boolean).length * SHIPPING_FEE_PER_STORE;
      if (subtotal + shippingFee > 2_147_483_647) {
        throw new BadRequestException("The order total is too large to process.");
      }
      for (const item of input.items) {
        const updated = await transaction.product.updateMany({
          where: { id: item.productId, status: "ACTIVE", stockQuantity: { gte: item.quantity } },
          data: { stockQuantity: { decrement: item.quantity }, sold: { increment: item.quantity } },
        });
        if (updated.count !== 1) {
          throw new ConflictException("Stock changed while you were checking out. Please review your cart.");
        }
      }
      // Marketing Campaign (Arif): campaign-এ বিক্রি গোনা আর voucher ব্যবহার — order-এর একই transaction-এ
      for (const sale of dealSales) await this.campaignPricing.recordDealSale(transaction, sale.deal, sale.quantity);
      const voucher = input.voucherCode
        ? await this.vouchers.redeemAtCheckout(transaction, { code: input.voucherCode, visitorId: input.visitorId, subtotal, shippingFee })
        : null;
      const discount = voucher?.discount ?? 0;

      const order = await transaction.order.create({
        data: {
          orderNumber: `VV-${randomBytes(16).toString("hex").toUpperCase()}`,
          customerId,
          lookupEmail: input.email.trim().toLowerCase(),
          recipient: input.recipient.trim(),
          phone: input.phone.trim(),
          addressLine: input.addressLine.trim(),
          city: input.city.trim(),
          postalCode: input.postalCode?.trim() || null,
          latitude: input.latitude ?? null,
          longitude: input.longitude ?? null,
          subtotal,
          shippingFee,
          discount, // Marketing Campaign: voucher-এর ছাড়
          voucherCode: voucher?.code ?? null,
          total: subtotal + shippingFee - discount,
          items: { create: orderItems },
          statusHistory: { create: { status: "PENDING", note: "Order placed." } },
        },
        include: orderIncludes,
      });
      return order;
    });
  }

  listCustomerOrders(customerId: string) {
    return this.prisma.order.findMany({
      where: { customerId },
      include: orderIncludes,
      orderBy: { createdAt: "desc" },
    });
  }

  async lookupGuestOrder(input: GuestOrderLookupDto) {
    const order = await this.prisma.order.findFirst({
      where: {
        orderNumber: input.orderNumber.trim().toUpperCase(),
        lookupEmail: input.email.trim().toLowerCase(),
        customerId: null,
      },
      include: orderIncludes,
    });
    if (!order) throw new NotFoundException("No guest order matched that order number and email.");
    return order;
  }

  listAdminOrders() {
    return this.prisma.order.findMany({
      include: { ...orderIncludes, customer: { select: { name: true, email: true } }, tracking: trackingSummary },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
  }

  async updateOrder(id: string, input: UpdateOrderDto) {
    return this.prisma.$transaction(async (transaction) => {
      const order = await transaction.order.findUnique({ where: { id }, include: { items: true } });
      if (!order) throw new NotFoundException("Order not found.");
      const statusChanged = input.status !== order.status;
      if (statusChanged && !allowedTransitions[order.status].includes(input.status)) {
        throw new BadRequestException(`Cannot move an order from ${order.status} to ${input.status}.`);
      }

      const statusUpdate = await transaction.order.updateMany({
        where: { id, status: order.status },
        data: { status: input.status },
      });
      if (statusUpdate.count !== 1) {
        throw new ConflictException("Order status changed while this update was being saved. Reload and try again.");
      }

      if (statusChanged && input.status === "CANCELLED") {
        for (const item of order.items) {
          await transaction.product.update({
            where: { id: item.productId },
            data: {
              stockQuantity: { increment: item.quantity },
              sold: { decrement: item.quantity },
            },
          });
        }
      }

      if (statusChanged && (input.status === "DELIVERED" || input.status === "CANCELLED")) {
        // Stop live tracking: invalidate the rider link and wipe the stored position.
        await transaction.deliveryTracking.updateMany({
          where: { orderId: id, endedAt: null },
          data: {
            endedAt: new Date(),
            latitude: null,
            longitude: null,
            accuracy: null,
            heading: null,
            speed: null,
            locationUpdatedAt: null,
          },
        });
      }

      return transaction.order.update({
        where: { id },
        data: {
          status: input.status,
          ...(input.trackingNumber !== undefined ? { trackingNumber: input.trackingNumber.trim() || null } : {}),
          ...(input.shippingCarrier !== undefined ? { shippingCarrier: input.shippingCarrier.trim() || null } : {}),
          ...(statusChanged || input.note?.trim()
            ? { statusHistory: { create: { status: input.status, note: input.note?.trim() || null } } }
            : {}),
        },
        include: { ...orderIncludes, customer: { select: { name: true, email: true } }, tracking: trackingSummary },
      });
    });
  }
}
