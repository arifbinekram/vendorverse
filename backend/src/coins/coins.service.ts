// VV Coins-এর daily check-in: প্রতিদিন একবার, টানা যত দিন তত streak, ৭ম দিনে বোনাস
import { ConflictException, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";

import { PrismaService } from "../prisma/prisma.service";

const REWARDS = [10, 10, 10, 10, 10, 10, 50]; // ১ থেকে ৭ নম্বর দিনের coin

// laptop-এর সময় অনুযায়ী আজকের তারিখ: "2026-12-02"
function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// "2026-12-02" → "2026-12-01"
function previousDay(key: string): string {
  const [year, month, day] = key.split("-").map(Number);
  return dayKey(new Date(year, month - 1, day - 1)); // Date নিজেই মাস/বছর বদলে নেয়
}

@Injectable()
export class CoinsService {
  constructor(private readonly prisma: PrismaService) {}

  // এই visitor-এর streak, মোট coin, আর আজ check-in হয়েছে কিনা
  async getStatus(visitorId: string) {
    const rows = await this.prisma.coinCheckIn.findMany({ where: { visitorId }, orderBy: { day: "desc" }, take: 400 });
    const days = new Set(rows.map((row) => row.day)); // যেসব দিনে check-in করেছে
    const today = dayKey(new Date());
    const checkedInToday = days.has(today);

    // আজ (আজ না করলে গতকাল) থেকে পেছনে গুনে টানা কয় দিন
    let streak = 0;
    let cursor = checkedInToday ? today : previousDay(today);
    while (days.has(cursor)) {
      streak += 1;
      cursor = previousDay(cursor);
    }

    return {
      streak,
      checkedInToday,
      balance: rows.reduce((sum, row) => sum + row.coins, 0), // মোট coin
      rewards: REWARDS,
      nextReward: REWARDS[streak % REWARDS.length], // পরের check-in-এ কত coin
    };
  }

  // আজকের check-in: দিনে একবারই হয় (database-এর unique নিয়মও তা আটকায়)
  async checkIn(visitorId: string) {
    const status = await this.getStatus(visitorId);
    if (status.checkedInToday) throw new ConflictException("Already checked in today. Come back tomorrow!");

    try {
      await this.prisma.coinCheckIn.create({
        data: { visitorId, day: dayKey(new Date()), coins: REWARDS[status.streak % REWARDS.length] },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException("Already checked in today. Come back tomorrow!"); // একসাথে দুইবার click করলে
      }
      throw error;
    }
    return this.getStatus(visitorId);
  }
}
