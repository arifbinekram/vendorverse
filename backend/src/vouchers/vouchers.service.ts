// Voucher-এর সব কাজ: চলমান voucher দেখানো, collect, checkout-এ যাচাই, আর admin-এর create/update/delete
import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";

import { PrismaService } from "../prisma/prisma.service";
import { RedeemVoucherDto, ValidateVoucherDto, VoucherDto } from "./voucher.dto";
import { calculateDiscount, getVoucherStatus, toVoucherView } from "./voucher-view";

// voucher-এর সাথে তার campaign-এর নাম আর slug
const withCampaign = { campaign: { select: { slug: true, name: true } } } satisfies Prisma.VoucherInclude;

@Injectable()
export class VouchersService {
  constructor(private readonly prisma: PrismaService) {}

  // এখন চলমান voucher (homeOnly = শুধু homepage-এর card-এর গুলো)
  async listLive(homeOnly: boolean) {
    const now = new Date();
    const vouchers = await this.prisma.voucher.findMany({
      where: {
        isActive: true,
        startsAt: { lte: now },
        endsAt: { gte: now },
        ...(homeOnly ? { showOnHome: true } : {}),
      },
      include: withCampaign,
      orderBy: [{ minSpend: "asc" }],
    });
    return vouchers.map((voucher) => toVoucherView(voucher, now));
  }

  // এই visitor কোন কোন voucher collect করেছে (শুধু id-র list)
  async claimedIds(visitorId: string) {
    const claims = await this.prisma.voucherClaim.findMany({ where: { visitorId }, select: { voucherId: true } });
    return claims.map((claim) => claim.voucherId);
  }

  // "Collect" button: claim-এর row বানানো আর claimedCount ১ বাড়ানো — দুইটাই একসাথে (transaction)
  async collect(voucherId: string, visitorId: string) {
    return this.prisma.$transaction(async (tx) => {
      const voucher = await tx.voucher.findUnique({ where: { id: voucherId } });
      if (!voucher) throw new NotFoundException("Voucher not found.");

      const already = await tx.voucherClaim.findUnique({ where: { voucherId_visitorId: { voucherId, visitorId } } });
      if (already) return { voucherId, collected: true, alreadyCollected: true }; // আগেই নিয়েছে

      const status = getVoucherStatus(voucher);
      if (status === "SOLD_OUT") throw new BadRequestException("Sorry, all of these vouchers have been collected.");
      if (status !== "LIVE") throw new BadRequestException("This voucher is not available right now.");

      await tx.voucherClaim.create({ data: { voucherId, visitorId } });
      await tx.voucher.update({ where: { id: voucherId }, data: { claimedCount: { increment: 1 } } });
      return { voucherId, collected: true, alreadyCollected: false };
    });
  }

  // Checkout-এ code যাচাই আর কত ছাড় হবে তার হিসাব (Orders module এটা ডাকবে)
  async validate({ code, subtotal, visitorId }: ValidateVoucherDto) {
    const voucher = await this.prisma.voucher.findUnique({ where: { code } });
    if (!voucher) return { valid: false, code, message: "Voucher code not found." };

    const claim = visitorId
      ? await this.prisma.voucherClaim.findUnique({ where: { voucherId_visitorId: { voucherId: voucher.id, visitorId } } })
      : null;
    if (claim?.usedAt) return { valid: false, code, message: "You have already used this voucher." };

    const status = getVoucherStatus(voucher);
    const usable = status === "LIVE" || (status === "SOLD_OUT" && claim !== null); // collect করা থাকলে sold out-এও চলে
    if (!usable) {
      const reason = status === "UPCOMING" ? "This voucher has not started yet." : "This voucher is not active now.";
      return { valid: false, code, message: reason };
    }
    if (subtotal < voucher.minSpend) {
      return { valid: false, code, message: `Add ৳${voucher.minSpend - subtotal} more to use this voucher.` };
    }

    const { discount, freeShipping } = calculateDiscount(voucher, subtotal);
    return {
      valid: true,
      code: voucher.code,
      title: voucher.title,
      type: voucher.type,
      discount, // কত টাকা কমবে
      freeShipping, // delivery charge মাফ কিনা
      message: freeShipping ? "Free shipping applied." : `৳${discount} discount applied.`,
    };
  }

  // Order place হওয়ার পর: voucher "ব্যবহার হয়েছে" লিখে রাখা
  async redeem({ code, visitorId }: RedeemVoucherDto) {
    const voucher = await this.prisma.voucher.findUnique({ where: { code } });
    if (!voucher) throw new NotFoundException("Voucher code not found.");

    return this.prisma.$transaction(async (tx) => {
      if (visitorId) {
        const claim = await tx.voucherClaim.findUnique({ where: { voucherId_visitorId: { voucherId: voucher.id, visitorId } } });
        if (claim?.usedAt) throw new ConflictException("This voucher was already used.");
        await tx.voucherClaim.upsert({
          where: { voucherId_visitorId: { voucherId: voucher.id, visitorId } },
          update: { usedAt: new Date() },
          create: { voucherId: voucher.id, visitorId, usedAt: new Date() },
        });
      }
      await tx.voucher.update({ where: { id: voucher.id }, data: { usedCount: { increment: 1 } } });
      return { redeemed: true, code: voucher.code };
    });
  }

  // ---------------- Admin ----------------

  // সব voucher, নতুনটা আগে
  async adminList() {
    const now = new Date();
    const vouchers = await this.prisma.voucher.findMany({ include: withCampaign, orderBy: { createdAt: "desc" } });
    return vouchers.map((voucher) => toVoucherView(voucher, now));
  }

  async create(input: VoucherDto) {
    const data = await this.toData(input);
    try {
      return toVoucherView(await this.prisma.voucher.create({ data, include: withCampaign }));
    } catch (error) {
      this.rethrow(error);
    }
  }

  async update(id: string, input: VoucherDto) {
    await this.ensureExists(id);
    const data = await this.toData(input);
    try {
      return toVoucherView(await this.prisma.voucher.update({ where: { id }, data, include: withCampaign }));
    } catch (error) {
      this.rethrow(error);
    }
  }

  async remove(id: string) {
    await this.ensureExists(id);
    await this.prisma.voucher.delete({ where: { id } }); // তার claim-গুলোও মুছে যায় (Cascade)
    return { deleted: true };
  }

  // form-এর data যাচাই করে database-এর আকারে আনা
  private async toData(input: VoucherDto) {
    const startsAt = new Date(input.startsAt);
    const endsAt = new Date(input.endsAt);
    if (endsAt <= startsAt) throw new BadRequestException("End time must be after the start time.");
    if (input.type === "PERCENT_OFF" && (input.value < 1 || input.value > 100)) {
      throw new BadRequestException("A percent voucher must be between 1 and 100.");
    }
    if (input.type === "AMOUNT_OFF" && input.value < 1) throw new BadRequestException("Discount amount must be at least ৳1.");

    const campaignId = input.campaignId || null; // খালি string → null
    if (campaignId) {
      const campaign = await this.prisma.campaign.findUnique({ where: { id: campaignId }, select: { id: true } });
      if (!campaign) throw new BadRequestException("The selected campaign does not exist.");
    }
    return {
      code: input.code,
      title: input.title.trim(),
      type: input.type,
      value: input.type === "FREE_SHIPPING" ? 0 : input.value,
      minSpend: input.minSpend,
      maxDiscount: input.type === "PERCENT_OFF" ? (input.maxDiscount ?? null) : null, // শুধু % voucher-এ লাগে
      totalQuantity: input.totalQuantity,
      startsAt,
      endsAt,
      isActive: input.isActive ?? true,
      showOnHome: input.showOnHome ?? false,
      campaignId,
    };
  }

  private async ensureExists(id: string) {
    const found = await this.prisma.voucher.findUnique({ where: { id }, select: { id: true } });
    if (!found) throw new NotFoundException("Voucher not found.");
  }

  // একই code দুইবার হলে বোঝার মতো error
  private rethrow(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ConflictException("Another voucher already uses this code.");
    }
    throw error;
  }
}
