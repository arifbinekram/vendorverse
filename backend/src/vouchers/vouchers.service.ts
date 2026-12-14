// Voucher-এর সব কাজ: চলমান voucher দেখানো, collect, checkout-এ যাচাই ও ব্যবহার, আর admin-এর create/update/delete
import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";

import { PrismaService } from "../prisma/prisma.service";
import { VoucherDto } from "./voucher.dto";
import { calculateDiscount, getVoucherStatus, toVoucherView } from "./voucher-view";

// সাধারণ database client বা transaction-এর client — দুটোই চলে
type Db = Prisma.TransactionClient;

// checkout-এ voucher যাচাইয়ের জন্য যা লাগে
export type CheckoutVoucherInput = {
  code: string; // customer-এর লেখা code
  visitorId?: string; // কোন browser (collect কে করেছে)
  subtotal: number; // product-গুলোর মোট দাম (campaign দামসহ)
  shippingFee: number; // delivery charge (FREE_SHIPPING voucher-এর জন্য)
};

// যাচাইয়ের ফল: ঠিক থাকলে কত ছাড়, না থাকলে কেন নয়
export type VoucherCheck =
  | { ok: true; claimId: string; voucherId: string; code: string; title: string; discount: number }
  | { ok: false; message: string };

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

  // Checkout-এর নিয়ম: code আছে? এই visitor collect করেছে? আগে ব্যবহার করেনি? সময় ঠিক? min spend পূরণ?
  // Checkout page-এর হিসাব (quote) আর আসল order — দুই জায়গাতেই এই একই function, তাই দুই জায়গায় একই ছাড়
  async checkForCheckout(db: Db, input: CheckoutVoucherInput): Promise<VoucherCheck> {
    const code = input.code.trim().toUpperCase(); // "save150 " → "SAVE150"
    const voucher = await db.voucher.findUnique({ where: { code } });
    if (!voucher) return { ok: false, message: "Voucher code not found." };

    const claim = input.visitorId
      ? await db.voucherClaim.findUnique({ where: { voucherId_visitorId: { voucherId: voucher.id, visitorId: input.visitorId } } })
      : null;
    if (!claim) return { ok: false, message: "Collect this voucher first from the Vouchers page." }; // আগে collect করতে হয়
    if (claim.usedAt) return { ok: false, message: "You have already used this voucher." }; // একজন একবারই

    const status = getVoucherStatus(voucher);
    if (status === "UPCOMING") return { ok: false, message: "This voucher has not started yet." };
    if (status !== "LIVE" && status !== "SOLD_OUT") return { ok: false, message: "This voucher has expired." }; // collect করা থাকলে sold out-এও চলে
    if (input.subtotal < voucher.minSpend) {
      return { ok: false, message: `Add ৳${voucher.minSpend - input.subtotal} more to use this voucher.` };
    }

    const { discount, freeShipping } = calculateDiscount(voucher, input.subtotal);
    const amount = freeShipping ? input.shippingFee : discount; // free shipping = delivery charge-এর সমান ছাড়
    if (amount <= 0) return { ok: false, message: "Your order already has free delivery." };
    return { ok: true, claimId: claim.id, voucherId: voucher.id, code: voucher.code, title: voucher.title, discount: amount };
  }

  // Order place হওয়ার সময় (order-এর transaction-এর ভেতরে): যাচাই + "ব্যবহার হয়েছে" লেখা — সব একসাথে, নয়তো কিছুই না
  async redeemAtCheckout(tx: Db, input: CheckoutVoucherInput) {
    const check = await this.checkForCheckout(tx, input);
    if (!check.ok) throw new BadRequestException(check.message); // ভুল voucher → order হবে না

    const used = await tx.voucherClaim.updateMany({
      where: { id: check.claimId, usedAt: null }, // একই মুহূর্তে দুইবার ব্যবহার আটকানো
      data: { usedAt: new Date() },
    });
    if (used.count !== 1) throw new ConflictException("This voucher was just used. Please try another one.");
    await tx.voucher.update({ where: { id: check.voucherId }, data: { usedCount: { increment: 1 } } }); // মোট ব্যবহার +১
    return { code: check.code, discount: check.discount };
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
