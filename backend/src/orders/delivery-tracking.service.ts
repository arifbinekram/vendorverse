import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";

import { PrismaService } from "../prisma/prisma.service";
import { CreateRiderLinkDto, GuestOrderLookupDto, RiderLocationDto } from "./orders.dto";

const MIN_UPDATE_INTERVAL_MS = 1500; // server-side throttle per order

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

const trackingFields = {
  riderName: true,
  latitude: true,
  longitude: true,
  accuracy: true,
  heading: true,
  speed: true,
  locationUpdatedAt: true,
  endedAt: true,
} as const;

const locationSelect = {
  orderNumber: true,
  status: true,
  latitude: true,
  longitude: true,
  tracking: { select: trackingFields },
} as const;

type LocationOrder = {
  orderNumber: string;
  status: string;
  latitude: number | null;
  longitude: number | null;
  tracking: {
    riderName: string | null;
    latitude: number | null;
    longitude: number | null;
    accuracy: number | null;
    heading: number | null;
    speed: number | null;
    locationUpdatedAt: Date | null;
    endedAt: Date | null;
  } | null;
};

@Injectable()
export class DeliveryTrackingService {
  constructor(private readonly prisma: PrismaService) {}

  private toLocationView(order: LocationOrder) {
    const tracking = order.tracking;
    const live = order.status === "SHIPPED" && !!tracking && !tracking.endedAt;
    const hasFix =
      live &&
      tracking.latitude !== null &&
      tracking.longitude !== null &&
      tracking.locationUpdatedAt !== null;

    return {
      orderNumber: order.orderNumber,
      status: order.status,
      destination:
        order.latitude !== null && order.longitude !== null
          ? { latitude: order.latitude, longitude: order.longitude }
          : null,
      riderName: live ? tracking.riderName : null,
      // The rider's position is only ever exposed while the order is SHIPPED.
      courier: hasFix
        ? {
            latitude: tracking.latitude as number,
            longitude: tracking.longitude as number,
            accuracy: tracking.accuracy,
            heading: tracking.heading,
            speed: tracking.speed,
            updatedAt: (tracking.locationUpdatedAt as Date).toISOString(),
          }
        : null,
    };
  }

  async locationForGuest(input: GuestOrderLookupDto) {
    const order = await this.prisma.order.findFirst({
      where: {
        orderNumber: input.orderNumber.trim().toUpperCase(),
        lookupEmail: input.email.trim().toLowerCase(),
        customerId: null,
      },
      select: locationSelect,
    });
    if (!order) throw new NotFoundException("No guest order matched that order number and email.");
    return this.toLocationView(order);
  }

  async locationForCustomer(customerId: string, orderNumber: string) {
    const order = await this.prisma.order.findFirst({
      where: { orderNumber: orderNumber.trim().toUpperCase(), customerId },
      select: locationSelect,
    });
    if (!order) throw new NotFoundException("Order not found.");
    return this.toLocationView(order);
  }

  async locationForAdmin(orderId: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId }, select: locationSelect });
    if (!order) throw new NotFoundException("Order not found.");
    return this.toLocationView(order);
  }

  /** Admin creates (or rotates) the private link the rider opens on their phone. */
  async createRiderLink(orderId: string, input: CreateRiderLinkDto) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId }, select: { status: true } });
    if (!order) throw new NotFoundException("Order not found.");
    if (order.status !== "PROCESSING" && order.status !== "SHIPPED") {
      throw new BadRequestException("A rider link can be created once the order is Processing or Shipped.");
    }

    const token = randomBytes(24).toString("base64url");
    const data = {
      riderName: input.riderName?.trim() || null,
      tokenHash: hashToken(token),
      latitude: null,
      longitude: null,
      accuracy: null,
      heading: null,
      speed: null,
      locationUpdatedAt: null,
      startedAt: null,
      endedAt: null,
    };
    await this.prisma.deliveryTracking.upsert({
      where: { orderId },
      create: { orderId, ...data },
      update: data,
    });
    // The raw token is returned once and never stored; creating a new link invalidates the old one.
    return { token, riderName: data.riderName };
  }

  private async trackingByToken(token?: string) {
    if (!token || token.length < 20 || token.length > 100) {
      throw new UnauthorizedException("This rider link is no longer valid.");
    }
    const tracking = await this.prisma.deliveryTracking.findUnique({
      where: { tokenHash: hashToken(token) },
      include: {
        order: {
          select: {
            orderNumber: true,
            status: true,
            recipient: true,
            phone: true,
            addressLine: true,
            city: true,
            latitude: true,
            longitude: true,
          },
        },
      },
    });
    if (
      !tracking ||
      tracking.endedAt ||
      tracking.order.status === "DELIVERED" ||
      tracking.order.status === "CANCELLED"
    ) {
      throw new UnauthorizedException("This rider link is no longer valid.");
    }
    return tracking;
  }

  async riderSession(token?: string) {
    const { order, riderName } = await this.trackingByToken(token);
    return {
      orderNumber: order.orderNumber,
      status: order.status,
      recipient: order.recipient,
      phone: order.phone,
      addressLine: order.addressLine,
      city: order.city,
      riderName,
      destination:
        order.latitude !== null && order.longitude !== null
          ? { latitude: order.latitude, longitude: order.longitude }
          : null,
      canShare: order.status === "SHIPPED",
    };
  }

  async recordLocation(token: string | undefined, input: RiderLocationDto) {
    const tracking = await this.trackingByToken(token);
    if (tracking.order.status !== "SHIPPED") {
      throw new ConflictException("Location sharing starts when the order is marked Shipped.");
    }

    const now = new Date();
    const result = await this.prisma.deliveryTracking.updateMany({
      where: {
        id: tracking.id,
        endedAt: null,
        OR: [
          { locationUpdatedAt: null },
          { locationUpdatedAt: { lt: new Date(now.getTime() - MIN_UPDATE_INTERVAL_MS) } },
        ],
      },
      data: {
        latitude: input.latitude,
        longitude: input.longitude,
        accuracy: input.accuracy ?? null,
        heading: input.heading ?? null,
        speed: input.speed ?? null,
        locationUpdatedAt: now,
        startedAt: tracking.startedAt ?? now,
      },
    });
    return { accepted: result.count === 1 };
  }
}
