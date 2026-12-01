"use client"; // "Check in" আর "Collect" চাপলে backend-এ request যায় — তাই Client Component

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import VoucherTicket from "@/components/campaign/VoucherTicket";
import { callBackend } from "@/lib/backend";
import { useVoucherWallet } from "@/lib/useVoucherWallet";
import { getVisitorId } from "@/lib/visitor";
import type { CoinStatus, Voucher } from "@/types";

const DEFAULT_REWARDS = [10, 10, 10, 10, 10, 10, 50]; // backend-এর উত্তর আসার আগে circle আঁকার জন্য

// Hero-র ডান পাশের দুটো ছোট card: VV Coins check-in আর voucher collect
// দুটোই database-এ save হয় (visitorId দিয়ে), তাই refresh দিলেও মুছে যায় না
export default function SidePanel({ vouchers }: { vouchers: Voucher[] }) {
  const [coins, setCoins] = useState<CoinStatus | null>(null); // backend থেকে আসা coin-এর অবস্থা
  const [checkingIn, setCheckingIn] = useState(false); // request চলছে কিনা
  const [coinError, setCoinError] = useState("");
  const wallet = useVoucherWallet(); // কোন voucher collect করা হয়েছে

  // page খুললে এই visitor-এর coin-এর অবস্থা আনা
  useEffect(() => {
    callBackend<CoinStatus>(`/coins?visitorId=${encodeURIComponent(getVisitorId())}`)
      .then(setCoins)
      .catch(() => setCoinError("VV Coins are not available right now."));
  }, []);

  // আজকের check-in → backend নতুন streak আর coin ফেরত দেয়
  async function handleCheckIn() {
    setCheckingIn(true);
    setCoinError("");
    try {
      setCoins(await callBackend<CoinStatus>("/coins/check-in", { method: "POST", body: { visitorId: getVisitorId() } }));
    } catch (error) {
      setCoinError(error instanceof Error ? error.message : "Check-in failed.");
    } finally {
      setCheckingIn(false);
    }
  }

  const rewards = coins?.rewards ?? DEFAULT_REWARDS;
  const streak = coins?.streak ?? 0;
  // ৭ দিনের কয়টা circle হলুদ হবে (৭ দিন পর আবার প্রথম থেকে)
  const filled = coins?.checkedInToday ? ((streak - 1) % rewards.length) + 1 : streak % rewards.length;

  return (
    <aside className="hidden w-64 shrink-0 flex-col gap-3 xl:flex" aria-label="Rewards">
      {/* VV Coins card */}
      <div className="rounded-xl border border-line bg-linear-to-br from-amber-50 to-white p-4">
        <div className="flex items-center gap-2">
          <Image src="/images/mock/coin.svg" alt="" width={30} height={30} />
          <div>
            <p className="text-sm font-bold">VV Coins · {coins?.balance ?? 0}</p>
            <p className="text-[11px] text-muted">Daily check-in · {streak}-day streak</p>
          </div>
        </div>
        {/* ৭ দিনের গোল ঘর — যতদিন হয়েছে সেগুলো হলুদ */}
        <div className="mt-3 flex justify-between">
          {rewards.map((reward, day) => (
            <div key={day} className="flex flex-col items-center gap-0.5">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
                  day < filled ? "bg-gold text-amber-900" : "bg-zinc-100 text-zinc-400"
                }`}
              >
                +{reward}
              </span>
              <span className="text-[10px] text-muted">D{day + 1}</span>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={handleCheckIn}
          disabled={!coins || coins.checkedInToday || checkingIn}
          className="mt-3 w-full rounded-lg bg-accent-500 py-1.5 text-xs font-bold text-white hover:bg-accent-600 disabled:bg-emerald-600"
        >
          {coins?.checkedInToday ? "Checked in ✓" : checkingIn ? "Checking in..." : `Check in · +${coins?.nextReward ?? 10} Coins`}
        </button>
        {coinError && <p className="mt-1.5 text-[11px] text-red-600">{coinError}</p>}
      </div>

      {/* Voucher card — admin যে voucher-এ "Show on homepage" দেয়, সেগুলো */}
      <div className="rounded-xl border border-line bg-white p-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold">Collect Vouchers</p>
          <Link href="/vouchers" className="text-[11px] font-semibold text-brand-600 hover:underline">
            View all
          </Link>
        </div>
        {vouchers.slice(0, 2).map((voucher) => (
          <div key={voucher.id} className="mt-2.5">
            <VoucherTicket
              voucher={voucher}
              compact
              collected={wallet.collected.includes(voucher.id)}
              busy={wallet.busyId === voucher.id}
              onCollect={() => wallet.collect(voucher.id)}
            />
          </div>
        ))}
        {vouchers.length === 0 && <p className="mt-2.5 text-xs text-muted">No vouchers right now.</p>}
        {wallet.error && <p className="mt-1.5 text-[11px] text-red-600">{wallet.error}</p>}
      </div>
    </aside>
  );
}
