import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";
import { SaveAddressDto } from "./auth.dto";

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  getProfile(customerId: string) {
    return this.prisma.customer.findUniqueOrThrow({
      where: { id: customerId },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] },
      },
    });
  }

  listAddresses(customerId: string) {
    return this.prisma.savedAddress.findMany({
      where: { customerId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });
  }

  async addAddress(customerId: string, input: SaveAddressDto) {
    if ((input.latitude === undefined) !== (input.longitude === undefined)) {
      throw new BadRequestException("Both map coordinates are required together.");
    }
    return this.prisma.$transaction(async (transaction) => {
      const existingCount = await transaction.savedAddress.count({ where: { customerId } });
      return transaction.savedAddress.create({
        data: { ...input, customerId, isDefault: existingCount === 0 },
      });
    });
  }

  async deleteAddress(customerId: string, addressId: string) {
    const address = await this.prisma.savedAddress.findFirst({ where: { id: addressId, customerId } });
    if (!address) throw new NotFoundException("Address not found.");
    await this.prisma.$transaction(async (transaction) => {
      await transaction.savedAddress.delete({ where: { id: addressId } });
      if (address.isDefault) {
        const nextDefault = await transaction.savedAddress.findFirst({
          where: { customerId },
          orderBy: { createdAt: "asc" },
        });
        if (nextDefault) {
          await transaction.savedAddress.update({
            where: { id: nextDefault.id },
            data: { isDefault: true },
          });
        }
      }
    });
    return { success: true };
  }

  async setDefaultAddress(customerId: string, addressId: string) {
    const address = await this.prisma.savedAddress.findFirst({ where: { id: addressId, customerId } });
    if (!address) throw new NotFoundException("Address not found.");
    await this.prisma.$transaction([
      this.prisma.savedAddress.updateMany({ where: { customerId }, data: { isDefault: false } }),
      this.prisma.savedAddress.update({ where: { id: addressId }, data: { isDefault: true } }),
    ]);
    return { success: true };
  }

  listWishlist(customerId: string) {
    return this.prisma.wishlistItem.findMany({
      where: {
        customerId,
        product: {
          status: "ACTIVE",
          store: { is: { status: "ACTIVE", vendor: { is: { status: "ACTIVE" } } } },
        },
      },
      include: {
        product: { include: { category: true, store: { include: { vendor: true } } } },
      },
      orderBy: { createdAt: "desc" },
    }).then((items) => items.map(({ product }) => ({
      ...product,
      category: product.category.slug,
      store: product.store.name,
      vendor: product.store.vendor.displayName,
      location: product.store.location,
    })));
  }

  async addWishlistItem(customerId: string, productId: string) {
    const product = await this.prisma.product.findFirst({
      where: {
        id: productId,
        status: "ACTIVE",
        store: { is: { status: "ACTIVE", vendor: { is: { status: "ACTIVE" } } } },
      },
      select: { id: true },
    });
    if (!product) throw new NotFoundException("Product not found.");
    await this.prisma.wishlistItem.upsert({
      where: { customerId_productId: { customerId, productId } },
      update: {},
      create: { customerId, productId },
    });
    return { success: true };
  }

  async removeWishlistItem(customerId: string, productId: string) {
    await this.prisma.wishlistItem.deleteMany({ where: { customerId, productId } });
    return { success: true };
  }
}
