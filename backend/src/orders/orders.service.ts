import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { OrderStatus, Prisma } from "@prisma/client";
import { randomBytes } from "node:crypto";

import { PrismaService } from "../prisma/prisma.service";
import { CreateOrderDto, GuestOrderLookupDto, UpdateOrderDto } from "./orders.dto";

const SHIPPING_FEE_PER_STORE = 60;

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

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async createOrder(input: CreateOrderDto, customerId?: string) {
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
      let subtotal = 0;
      const storeShipping = new Map<string, boolean>();
      const orderItems: Prisma.OrderItemCreateWithoutOrderInput[] = [];

      for (const item of input.items) {
        const product = productById.get(item.productId);
        if (!product) throw new ConflictException("A product is no longer available.");
        if (product.stockQuantity < item.quantity) {
          throw new ConflictException(`Only ${product.stockQuantity} left for "${product.title}".`);
        }

        subtotal += product.price * item.quantity;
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
          unitPrice: product.price,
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
          subtotal,
          shippingFee,
          total: subtotal + shippingFee,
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
      include: { ...orderIncludes, customer: { select: { name: true, email: true } } },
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
        include: { ...orderIncludes, customer: { select: { name: true, email: true } } },
      });
    });
  }
}
